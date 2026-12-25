<?php

use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    Setting::setMany(Setting::defaults());
});

test('api health endpoint returns philippine localization metadata', function () {
    $this->getJson('/api/v1/health')
        ->assertOk()
        ->assertJsonPath('status', 'ok')
        ->assertJsonPath('currency_code', 'PHP')
        ->assertJsonPath('timezone', 'Asia/Manila');
});

test('api login issues a bearer token, authenticates me endpoint, and revokes on logout', function () {
    $store = Store::create(['name' => 'Makati Flagship', 'code' => 'MKT-01', 'address' => 'Makati City']);
    $cashier = User::factory()->cashier()->create([
        'username' => 'api_cashier',
        'password' => 'secret123',
    ]);
    $cashier->stores()->attach($store->id);

    $login = $this->postJson('/api/v1/auth/login', [
        'username' => 'api_cashier',
        'password' => 'secret123',
        'device_name' => 'Android POS',
    ])->assertOk();

    $token = $login->json('token');
    expect($token)->toBeString()->toContain('|');

    $this->withToken($token)
        ->getJson('/api/v1/auth/me')
        ->assertOk()
        ->assertJsonPath('user.username', 'api_cashier')
        ->assertJsonPath('user.stores.0.code', 'MKT-01');

    $this->withToken($token)
        ->postJson('/api/v1/auth/logout')
        ->assertOk();

    // Revoked token is rejected
    $this->withToken($token)
        ->getJson('/api/v1/auth/me')
        ->assertUnauthorized();
});

test('api pos checkout deducts store inventory and enforces role restrictions', function () {
    $storeA = Store::create(['name' => 'Makati', 'code' => 'MKT-01', 'address' => 'Makati']);
    $storeB = Store::create(['name' => 'Cebu', 'code' => 'CEB-02', 'address' => 'Cebu']);
    $product = Product::create([
        'name' => 'Kopiko Blanca',
        'sku' => 'KOP-001',
        'barcode' => '4800016644801',
        'purchase_price' => 70,
        'selling_price' => 95,
        'low_stock_threshold' => 10,
        'unit' => 'pack',
    ]);
    $gcash = PaymentMethod::create(['name' => 'GCash', 'code' => 'gcash', 'is_active' => true, 'requires_reference' => true]);

    $cashier = User::factory()->cashier()->create(['username' => 'cashier1', 'password' => 'password']);
    $cashier->stores()->attach($storeA->id);

    $admin = User::factory()->admin()->create(['username' => 'admin1', 'password' => 'password']);

    app(InventoryService::class)->adjustStock($storeA, $product, $admin, 12, StockMovement::TYPE_INITIAL_STOCK);

    $cashierToken = $this->postJson('/api/v1/auth/login', [
        'username' => 'cashier1',
        'password' => 'password',
    ])->json('token');

    // Cashier can bootstrap POS for assigned Store A, forbidden on Store B & Settings
    $this->withToken($cashierToken)->getJson("/api/v1/pos/bootstrap?store_id={$storeA->id}")->assertOk();
    $this->withToken($cashierToken)->getJson("/api/v1/pos/bootstrap?store_id={$storeB->id}")->assertForbidden();
    $this->withToken($cashierToken)->getJson('/api/v1/settings')->assertForbidden();

    // Cashier completes POS checkout via API
    $checkout = $this->withToken($cashierToken)->postJson('/api/v1/pos/checkout', [
        'store_id' => $storeA->id,
        'customer_name' => 'Mobile Walk-in',
        'discount_type' => 'fixed',
        'discount_value' => 10,
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
        'payments' => [['payment_method_id' => $gcash->id, 'amount' => 180, 'reference_number' => 'GC-9988']],
    ])->assertCreated();

    $saleId = $checkout->json('sale.id');
    expect((float) $checkout->json('sale.total_amount'))->toBe(180.0);
    expect(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(10);

    // Cashier cannot void via API
    $this->withToken($cashierToken)
        ->postJson("/api/v1/sales/{$saleId}/void", ['reason' => 'Test'])
        ->assertForbidden();

    // Admin can void via API and stock restores to 12
    $adminToken = $this->postJson('/api/v1/auth/login', [
        'username' => 'admin1',
        'password' => 'password',
    ])->json('token');

    $this->withToken($adminToken)
        ->postJson("/api/v1/sales/{$saleId}/void", ['reason' => 'Customer returned'])
        ->assertOk()
        ->assertJsonPath('sale.status', 'voided');

    expect(StoreInventory::where('store_id', $storeA->id)->where('product_id', $product->id)->value('quantity'))->toBe(12);
});

test('api inventory adjustment, transfer, dashboard, and reports work for authorized roles', function () {
    $storeA = Store::create(['name' => 'Makati', 'code' => 'MKT-01', 'address' => 'Makati']);
    $storeB = Store::create(['name' => 'QC', 'code' => 'QCT-02', 'address' => 'Quezon City']);
    $product = Product::create([
        'name' => 'Piattos Cheese',
        'sku' => 'SNK-001',
        'purchase_price' => 30,
        'selling_price' => 45,
        'low_stock_threshold' => 10,
        'unit' => 'pack',
    ]);
    $admin = User::factory()->admin()->create(['username' => 'boss', 'password' => 'password']);

    $token = $this->postJson('/api/v1/auth/login', [
        'username' => 'boss',
        'password' => 'password',
    ])->json('token');

    $this->withToken($token)->postJson('/api/v1/inventory/adjust', [
        'store_id' => $storeA->id,
        'product_id' => $product->id,
        'direction' => 'in',
        'quantity' => 25,
        'notes' => 'Mobile cycle count',
    ])->assertCreated();

    $this->withToken($token)->postJson('/api/v1/inventory/transfers', [
        'from_store_id' => $storeA->id,
        'to_store_id' => $storeB->id,
        'items' => [['product_id' => $product->id, 'quantity' => 8]],
        'notes' => 'Transfer to QC',
    ])->assertCreated();

    expect(StoreInventory::where('store_id', $storeA->id)->value('quantity'))->toBe(17)
        ->and(StoreInventory::where('store_id', $storeB->id)->value('quantity'))->toBe(8);

    $this->withToken($token)->getJson('/api/v1/dashboard')->assertOk()->assertJsonPath('metrics.total_stores', 2);
    $this->withToken($token)->getJson('/api/v1/reports')->assertOk();
    $this->withToken($token)->getJson('/api/v1/stores')->assertOk();
    $this->withToken($token)->getJson('/api/v1/settings')->assertOk();
});
