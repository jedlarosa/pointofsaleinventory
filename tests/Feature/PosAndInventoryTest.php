<?php

use App\Models\Category;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Models\Supplier;
use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
    Setting::setMany(Setting::defaults());
});

function createStoreAndProduct(): array
{
    $storeA = Store::create([
        'name' => 'Makati Branch',
        'code' => 'MKT-01',
        'address' => 'Ayala Ave, Makati City',
    ]);

    $storeB = Store::create([
        'name' => 'Cebu Branch',
        'code' => 'CEB-02',
        'address' => 'IT Park, Cebu City',
    ]);

    $category = Category::create([
        'name' => 'Beverages',
        'slug' => 'beverages',
    ]);

    $product = Product::create([
        'category_id' => $category->id,
        'name' => 'Kopiko Blanca 10s',
        'sku' => 'BEV-001',
        'barcode' => '4800016644801',
        'purchase_price' => 70.00,
        'selling_price' => 100.00,
        'low_stock_threshold' => 10,
        'unit' => 'pack',
        'is_active' => true,
    ]);

    $cash = PaymentMethod::create([
        'name' => 'Cash',
        'code' => 'cash',
        'is_active' => true,
        'requires_reference' => false,
        'sort_order' => 1,
    ]);

    $gcash = PaymentMethod::create([
        'name' => 'GCash',
        'code' => 'gcash',
        'is_active' => true,
        'requires_reference' => true,
        'sort_order' => 2,
    ]);

    return [$storeA, $storeB, $product, $cash, $gcash];
}

test('pos checkout automatically deducts inventory per store, supports split payments, and creates movement history', function () {
    [$storeA, $storeB, $product, $cash, $gcash] = createStoreAndProduct();

    $cashier = User::factory()->cashier()->create();
    $cashier->stores()->attach($storeA->id);

    app(InventoryService::class)->adjustStock($storeA, $product, $cashier, 20, StockMovement::TYPE_INITIAL_STOCK);
    app(InventoryService::class)->adjustStock($storeB, $product, $cashier, 15, StockMovement::TYPE_INITIAL_STOCK);

    // Checkout 3 packs (₱300) with ₱20 fixed discount = ₱280 total, split Cash ₱100 + GCash ₱180
    $response = $this->actingAs($cashier)->post('/pos/checkout', [
        'store_id' => $storeA->id,
        'customer_name' => 'Juan Customer',
        'discount_type' => 'fixed',
        'discount_value' => 20,
        'items' => [
            ['product_id' => $product->id, 'quantity' => 3],
        ],
        'payments' => [
            ['payment_method_id' => $cash->id, 'amount' => 100],
            ['payment_method_id' => $gcash->id, 'amount' => 180, 'reference_number' => 'GC-123456'],
        ],
    ]);

    $sale = Sale::query()->firstOrFail();
    $response->assertRedirect("/sales/{$sale->id}/receipt");

    expect((float) $sale->subtotal)->toBe(300.0)
        ->and((float) $sale->discount_amount)->toBe(20.0)
        ->and((float) $sale->total_amount)->toBe(280.0)
        ->and((float) $sale->paid_amount)->toBe(280.0)
        ->and((float) $sale->change_amount)->toBe(0.0)
        ->and($sale->transaction_number)->toStartWith('INV-')
        ->and($sale->payments)->toHaveCount(2);

    // Store A deducted from 20 -> 17; Store B untouched at 15!
    $invA = StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->firstOrFail();
    $invB = StoreInventory::where('store_id', $storeB->id)->where('product_id', $product->id)->firstOrFail();

    expect($invA->quantity)->toBe(17)
        ->and($invB->quantity)->toBe(15);

    // Stock movement recorded with responsible user
    $this->assertDatabaseHas('stock_movements', [
        'store_id' => $storeA->id,
        'product_id' => $product->id,
        'user_id' => $cashier->id,
        'type' => StockMovement::TYPE_SALE,
        'quantity_change' => -3,
        'quantity_before' => 20,
        'quantity_after' => 17,
    ]);

    // Printable receipt loads cleanly
    $this->actingAs($cashier)->get("/sales/{$sale->id}/receipt")->assertOk();
});

test('negative stock is prevented by default during sales and adjustments unless explicitly enabled', function () {
    [$storeA, , $product, $cash] = createStoreAndProduct();
    $admin = User::factory()->admin()->create();

    app(InventoryService::class)->adjustStock($storeA, $product, $admin, 2, StockMovement::TYPE_INITIAL_STOCK);

    // Trying to sell 5 units when only 2 exist fails validation and rolls back
    $this->actingAs($admin)->post('/pos/checkout', [
        'store_id' => $storeA->id,
        'discount_type' => 'fixed',
        'discount_value' => 0,
        'items' => [
            ['product_id' => $product->id, 'quantity' => 5],
        ],
        'payments' => [
            ['payment_method_id' => $cash->id, 'amount' => 500],
        ],
    ])->assertSessionHasErrors('stock');

    expect(Sale::count())->toBe(0);
    expect(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(2);

    // Enabling allow_negative_stock explicitly permits it
    Setting::setMany(['allow_negative_stock' => true]);

    $this->actingAs($admin)->post('/pos/checkout', [
        'store_id' => $storeA->id,
        'discount_type' => 'fixed',
        'discount_value' => 0,
        'items' => [
            ['product_id' => $product->id, 'quantity' => 5],
        ],
        'payments' => [
            ['payment_method_id' => $cash->id, 'amount' => 500],
        ],
    ])->assertRedirect();

    expect(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(-3);
});

test('stock transfer deducts from source store and adds to destination store with audit history', function () {
    [$storeA, $storeB, $product] = createStoreAndProduct();
    $staff = User::factory()->inventoryStaff()->create();
    $staff->stores()->sync([$storeA->id, $storeB->id]);

    app(InventoryService::class)->adjustStock($storeA, $product, $staff, 30, StockMovement::TYPE_INITIAL_STOCK);
    app(InventoryService::class)->adjustStock($storeB, $product, $staff, 5, StockMovement::TYPE_INITIAL_STOCK);

    $this->actingAs($staff)->post('/inventory/transfers', [
        'from_store_id' => $storeA->id,
        'to_store_id' => $storeB->id,
        'notes' => 'Branch restock transfer',
        'items' => [
            ['product_id' => $product->id, 'quantity' => 12],
        ],
    ])->assertRedirect();

    expect(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(18)
        ->and(StoreInventory::where('store_id', $storeB->id)->where('product_id', $product->id)->value('quantity'))->toBe(17);

    $this->assertDatabaseHas('stock_movements', [
        'store_id' => $storeA->id,
        'type' => StockMovement::TYPE_TRANSFER_OUT,
        'quantity_change' => -12,
        'user_id' => $staff->id,
    ]);

    $this->assertDatabaseHas('stock_movements', [
        'store_id' => $storeB->id,
        'type' => StockMovement::TYPE_TRANSFER_IN,
        'quantity_change' => 12,
        'user_id' => $staff->id,
    ]);
});

test('only authorized users can void or refund sales and voiding restores stock', function () {
    [$storeA, , $product, $cash] = createStoreAndProduct();

    $manager = User::factory()->manager()->create();
    $manager->stores()->attach($storeA->id);

    $cashier = User::factory()->cashier()->create();
    $cashier->stores()->attach($storeA->id);

    app(InventoryService::class)->adjustStock($storeA, $product, $manager, 10, StockMovement::TYPE_INITIAL_STOCK);

    $this->actingAs($cashier)->post('/pos/checkout', [
        'store_id' => $storeA->id,
        'discount_type' => 'fixed',
        'discount_value' => 0,
        'items' => [['product_id' => $product->id, 'quantity' => 4]],
        'payments' => [['payment_method_id' => $cash->id, 'amount' => 400]],
    ])->assertRedirect();

    $sale = Sale::firstOrFail();
    expect(StoreInventory::where('store_id', $storeA->id)->value('quantity'))->toBe(6);

    // Cashier is forbidden from voiding
    $this->actingAs($cashier)
        ->post("/sales/{$sale->id}/void", ['reason' => 'Mistake'])
        ->assertForbidden();

    // Manager assigned to store can void and stock returns to 10
    $this->actingAs($manager)
        ->post("/sales/{$sale->id}/void", ['reason' => 'Customer cancelled order'])
        ->assertRedirect();

    $sale->refresh();
    expect($sale->status)->toBe(Sale::STATUS_VOIDED)
        ->and($sale->voided_by)->toBe($manager->id)
        ->and(StoreInventory::where('store_id', $storeA->id)->value('quantity'))->toBe(10);
});

test('purchases can be created and received partially or fully into store inventory', function () {
    [$storeA, , $product] = createStoreAndProduct();
    $staff = User::factory()->inventoryStaff()->create();
    $staff->stores()->attach($storeA->id);

    $supplier = Supplier::create([
        'name' => 'Metro FMCG Distributors',
        'contact_person' => 'Roberto Tan',
        'phone' => '+63 917 111 2222',
    ]);

    $this->actingAs($staff)->post('/purchases', [
        'store_id' => $storeA->id,
        'supplier_id' => $supplier->id,
        'purchase_date' => now()->toDateString(),
        'receive_now' => false,
        'items' => [
            ['product_id' => $product->id, 'quantity_ordered' => 25, 'unit_cost' => 68.50],
        ],
    ])->assertRedirect();

    $purchase = Purchase::with('items')->firstOrFail();
    expect($purchase->status)->toBe(Purchase::STATUS_ORDERED)
        ->and((float) $purchase->total_cost)->toBe(1712.50);

    $item = $purchase->items->first();

    // Partial receive of 10 units
    $this->actingAs($staff)->post("/purchases/{$purchase->id}/receive", [
        'items' => [['id' => $item->id, 'quantity_to_receive' => 10]],
    ])->assertRedirect();

    expect($purchase->fresh()->status)->toBe(Purchase::STATUS_PARTIAL)
        ->and(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(10);

    // Remaining receive of 15 units
    $this->actingAs($staff)->post("/purchases/{$purchase->id}/receive", [
        'items' => [['id' => $item->id, 'quantity_to_receive' => 15]],
    ])->assertRedirect();

    expect($purchase->fresh()->status)->toBe(Purchase::STATUS_RECEIVED)
        ->and(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(25)
        ->and((float) $product->fresh()->purchase_price)->toBe(68.50);
});
