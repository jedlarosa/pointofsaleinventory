<?php

use App\Http\Controllers\Auth\Login;
use App\Http\Controllers\Dashboard;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\PosController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\StoreController;
use App\Http\Controllers\SupplierController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Guest routes
Route::middleware('guest')->group(function () {
    Route::get('/', [Login::class, 'showLoginForm'])->name('login');
    Route::post('/login', [Login::class, 'login'])->name('login.submit');
});

// Authenticated routes
Route::middleware(['auth', 'role'])->group(function () {
    Route::get('/dashboard', [Dashboard::class, 'index'])->name('dashboard');
    Route::get('/profile', [UserController::class, 'editProfile'])->name('profile.edit');
    Route::put('/profile', [UserController::class, 'updateProfile'])->name('profile.update');
    Route::post('/logout', [Login::class, 'logout'])->name('logout');

    // Point of Sale & Sales History (Admin, Manager, Cashier)
    Route::middleware('role:admin,manager,cashier')->group(function () {
        Route::get('/pos', [PosController::class, 'index'])->name('pos.index');
        Route::post('/pos/checkout', [PosController::class, 'checkout'])->name('pos.checkout');

        Route::get('/sales', [SaleController::class, 'index'])->name('sales.index');
        Route::get('/sales/{sale}', [SaleController::class, 'show'])->name('sales.show');
        Route::get('/sales/{sale}/receipt', [SaleController::class, 'receipt'])->name('sales.receipt');
    });

    // Void & Refund Transactions (Admin, Manager ONLY)
    Route::middleware('role:admin,manager')->group(function () {
        Route::post('/sales/{sale}/void', [SaleController::class, 'void'])->name('sales.void');
        Route::post('/sales/{sale}/refund', [SaleController::class, 'refund'])->name('sales.refund');
    });

    // Products, Categories, Brands & Inventory (Admin, Manager, Inventory Staff)
    Route::middleware('role:admin,manager,inventory_staff')->group(function () {
        Route::resource('products', ProductController::class)->except(['show']);
        Route::get('/catalog/taxonomy', [ProductController::class, 'taxonomy'])->name('catalog.taxonomy');
        Route::post('/categories', [ProductController::class, 'storeCategory'])->name('categories.store');
        Route::delete('/categories/{category}', [ProductController::class, 'destroyCategory'])->name('categories.destroy');
        Route::post('/brands', [ProductController::class, 'storeBrand'])->name('brands.store');
        Route::delete('/brands/{brand}', [ProductController::class, 'destroyBrand'])->name('brands.destroy');

        Route::get('/inventory', [InventoryController::class, 'index'])->name('inventory.index');
        Route::post('/inventory/adjust', [InventoryController::class, 'adjust'])->name('inventory.adjust');
        Route::get('/inventory/transfers', [InventoryController::class, 'transfers'])->name('inventory.transfers');
        Route::post('/inventory/transfers', [InventoryController::class, 'storeTransfer'])->name('inventory.transfers.store');
        Route::get('/inventory/movements', [InventoryController::class, 'movements'])->name('inventory.movements');

        // Suppliers & Purchases
        Route::get('/suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
        Route::post('/suppliers', [SupplierController::class, 'store'])->name('suppliers.store');
        Route::put('/suppliers/{supplier}', [SupplierController::class, 'update'])->name('suppliers.update');
        Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('suppliers.destroy');

        Route::get('/purchases', [PurchaseController::class, 'index'])->name('purchases.index');
        Route::get('/purchases/create', [PurchaseController::class, 'create'])->name('purchases.create');
        Route::post('/purchases', [PurchaseController::class, 'store'])->name('purchases.store');
        Route::get('/purchases/{purchase}', [PurchaseController::class, 'show'])->name('purchases.show');
        Route::post('/purchases/{purchase}/receive', [PurchaseController::class, 'receive'])->name('purchases.receive');
        Route::post('/purchases/{purchase}/cancel', [PurchaseController::class, 'cancel'])->name('purchases.cancel');
    });

    // Store Management, User Management & Reports (Admin, Manager)
    Route::middleware('role:admin,manager')->group(function () {
        Route::resource('stores', StoreController::class);
        Route::post('/stores/{store}/employees', [StoreController::class, 'syncEmployees'])->name('stores.employees.sync');

        Route::resource('users', UserController::class)->except(['show']);

        Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('/reports/export', [ReportController::class, 'export'])->name('reports.export');
    });

    // System & Philippine Localization Settings (Admin ONLY)
    Route::middleware('role:admin')->group(function () {
        Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
        Route::put('/settings', [SettingController::class, 'update'])->name('settings.update');
        Route::post('/settings/payment-methods', [SettingController::class, 'storePaymentMethod'])->name('settings.payment-methods.store');
        Route::put('/settings/payment-methods/{paymentMethod}', [SettingController::class, 'updatePaymentMethod'])->name('settings.payment-methods.update');
        Route::delete('/settings/payment-methods/{paymentMethod}', [SettingController::class, 'destroyPaymentMethod'])->name('settings.payment-methods.destroy');
    });
});

// Fallback 404
Route::fallback(function () {
    return Inertia::render('Errors/NotFound')->toResponse(request())->setStatusCode(404);
});
