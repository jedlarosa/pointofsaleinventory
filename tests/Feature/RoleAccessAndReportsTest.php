<?php

use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\User;
use App\Services\InventoryService;
use App\Services\SaleService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
    Setting::setMany(Setting::defaults());
});

test('role based access control restricts cashiers, inventory staff, and managers properly', function () {
    $storeA = Store::create(['name' => 'Store A', 'code' => 'STA-01', 'address' => 'Manila']);
    $storeB = Store::create(['name' => 'Store B', 'code' => 'STB-02', 'address' => 'Cebu']);

    $manager = User::factory()->manager()->create();
    $manager->stores()->attach($storeA->id);

    $cashier = User::factory()->cashier()->create();
    $cashier->stores()->attach($storeA->id);

    $inventory = User::factory()->inventoryStaff()->create();
    $inventory->stores()->attach($storeA->id);

    // Cashier cannot access settings, stores, users, reports, products, purchases, or Store B POS
    $this->actingAs($cashier)->get('/settings')->assertForbidden();
    $this->actingAs($cashier)->get('/stores')->assertForbidden();
    $this->actingAs($cashier)->get('/users')->assertForbidden();
    $this->actingAs($cashier)->get('/reports')->assertForbidden();
    $this->actingAs($cashier)->get('/products')->assertForbidden();
    $this->actingAs($cashier)->get('/purchases')->assertForbidden();
    $this->actingAs($cashier)->get("/pos?store_id={$storeB->id}")->assertForbidden();
    $this->actingAs($cashier)->get("/pos?store_id={$storeA->id}")->assertOk();

    // Inventory Staff can access products/inventory/purchases but not POS, settings, stores, users, or reports
    $this->actingAs($inventory)->get('/products')->assertOk();
    $this->actingAs($inventory)->get('/inventory')->assertOk();
    $this->actingAs($inventory)->get('/purchases')->assertOk();
    $this->actingAs($inventory)->get('/pos')->assertForbidden();
    $this->actingAs($inventory)->get('/settings')->assertForbidden();
    $this->actingAs($inventory)->get('/users')->assertForbidden();
    $this->actingAs($inventory)->get('/reports')->assertForbidden();
    $this->actingAs($inventory)->get("/inventory?store_id={$storeB->id}")->assertForbidden();

    // Manager can access assigned Store A, reports, users, POS — but NOT unassigned Store B or admin settings
    $this->actingAs($manager)->get("/stores/{$storeA->id}")->assertOk();
    $this->actingAs($manager)->get("/stores/{$storeB->id}")->assertForbidden();
    $this->actingAs($manager)->get('/stores/create')->assertForbidden();
    $this->actingAs($manager)->get('/settings')->assertForbidden();
    $this->actingAs($manager)->get('/reports')->assertOk();
});

test('reports render and export to csv and excel cleanly', function () {
    $admin = User::factory()->admin()->create();
    $store = Store::create(['name' => 'Makati Flagship', 'code' => 'MKT-01', 'address' => 'Makati City']);
    $product = Product::create([
        'name' => 'Piattos Cheese 85g',
        'sku' => 'SNK-001',
        'purchase_price' => 30.00,
        'selling_price' => 45.00,
        'low_stock_threshold' => 10,
        'unit' => 'pack',
    ]);
    $cash = PaymentMethod::create(['name' => 'Cash', 'code' => 'cash', 'is_active' => true]);

    app(InventoryService::class)->adjustStock($store, $product, $admin, 20, StockMovement::TYPE_INITIAL_STOCK);
    app(SaleService::class)->createSale($store, $admin, [
        'items' => [['product_id' => $product->id, 'quantity' => 5]],
        'payments' => [['payment_method_id' => $cash->id, 'amount' => 225]],
    ]);

    $this->actingAs($admin)->get('/dashboard')->assertOk();
    $this->actingAs($admin)->get('/reports')->assertOk();

    $csvResponse = $this->actingAs($admin)->get('/reports/export?section=best_sellers&format=csv');
    $csvResponse->assertOk();
    expect($csvResponse->headers->get('content-type'))->toContain('text/csv');
    expect($csvResponse->streamedContent())->toContain('Piattos Cheese 85g');

    $excelResponse = $this->actingAs($admin)->get('/reports/export?section=profit&format=excel');
    $excelResponse->assertOk();
    expect($excelResponse->headers->get('content-type'))->toContain('application/vnd.ms-excel');
    expect($excelResponse->streamedContent())->toContain('<Workbook');
});

test('admin can update philippine settings and manage payment methods', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->put('/settings', [
        'business_name' => 'Pinoy Mart Corp',
        'business_address' => 'BGC, Taguig City',
        'business_phone' => '+63 2 8888 0000',
        'business_tin' => '999-888-777-000',
        'currency_code' => 'PHP',
        'currency_symbol' => '₱',
        'timezone' => 'Asia/Manila',
        'date_format' => 'YYYY-MM-DD',
        'vat_enabled' => true,
        'vat_rate' => 12,
        'vat_inclusive' => true,
        'allow_negative_stock' => false,
        'receipt_header' => 'OFFICIAL RECEIPT',
        'receipt_footer' => 'Salamat po!',
    ])->assertRedirect();

    expect(Setting::getValue('business_name'))->toBe('Pinoy Mart Corp')
        ->and(Setting::getValue('business_tin'))->toBe('999-888-777-000');

    $this->actingAs($admin)->post('/settings/payment-methods', [
        'name' => 'QRPh',
        'requires_reference' => true,
        'is_active' => true,
    ])->assertRedirect();

    $this->assertDatabaseHas('payment_methods', [
        'name' => 'QRPh',
        'requires_reference' => true,
    ]);
});

test('vat exclusive calculation and sale refund restore inventory properly', function () {
    Setting::setMany([
        'vat_enabled' => true,
        'vat_rate' => 12.0,
        'vat_inclusive' => false,
    ]);

    $admin = User::factory()->admin()->create();
    $store = Store::create(['name' => 'BGC Branch', 'code' => 'BGC-01', 'address' => 'Taguig']);
    $product = Product::create([
        'name' => 'Bottled Water',
        'sku' => 'WTR-001',
        'purchase_price' => 10.00,
        'selling_price' => 100.00,
        'low_stock_threshold' => 5,
        'unit' => 'bottle',
    ]);
    $cash = PaymentMethod::create(['name' => 'Cash', 'code' => 'cash', 'is_active' => true]);

    app(InventoryService::class)->adjustStock($store, $product, $admin, 10, StockMovement::TYPE_INITIAL_STOCK);

    // 2 items = 200 subtotal + 12% VAT (24) = 224 total
    $sale = app(SaleService::class)->createSale($store, $admin, [
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payments' => [['payment_method_id' => $cash->id, 'amount' => 300]],
    ]);

    expect((float) $sale->subtotal)->toBe(200.0)
        ->and((float) $sale->tax_amount)->toBe(24.0)
        ->and((float) $sale->total_amount)->toBe(224.0)
        ->and((float) $sale->change_amount)->toBe(76.0);

    $this->actingAs($admin)
        ->post("/sales/{$sale->id}/refund", ['reason' => 'Defective item returned'])
        ->assertRedirect();

    expect($sale->fresh()->status)->toBe('refunded');
    $this->assertDatabaseHas('stock_movements', [
        'store_id' => $store->id,
        'product_id' => $product->id,
        'type' => StockMovement::TYPE_SALE_REFUND,
        'quantity_change' => 2,
        'quantity_after' => 10,
    ]);
});

test('manager cannot escalate privileges or manage users outside assigned stores', function () {
    $storeA = Store::create(['name' => 'Branch A', 'code' => 'BRA-01', 'address' => 'Manila']);
    $storeB = Store::create(['name' => 'Branch B', 'code' => 'BRB-02', 'address' => 'Cebu']);

    $admin = User::factory()->admin()->create();
    $manager = User::factory()->manager()->create();
    $manager->stores()->attach($storeA->id);

    $otherCashier = User::factory()->cashier()->create();
    $otherCashier->stores()->attach($storeB->id);

    // Manager cannot edit admin or cashier in another store
    $this->actingAs($manager)->get("/users/{$admin->id}/edit")->assertForbidden();
    $this->actingAs($manager)->get("/users/{$otherCashier->id}/edit")->assertForbidden();

    // Manager cannot create an admin role user
    $this->actingAs($manager)->post('/users', [
        'name' => 'Rogue Admin',
        'username' => 'rogue_admin',
        'email' => 'rogue@example.com',
        'role' => User::ROLE_ADMIN,
        'password' => 'secret123',
        'store_ids' => [$storeA->id],
    ])->assertSessionHasErrors('role');
});
