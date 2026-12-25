<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\OperationsController;
use App\Http\Controllers\Api\PosController;
use App\Http\Controllers\Api\SaleController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public health & authentication
    Route::get('/health', [AuthController::class, 'health']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    // Token-authenticated endpoints
    Route::middleware(['api.auth', 'role'])->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        Route::get('/dashboard', [DashboardController::class, 'index']);

        // POS & Sales (Admin, Manager, Cashier)
        Route::middleware('role:admin,manager,cashier')->group(function () {
            Route::get('/pos/bootstrap', [PosController::class, 'bootstrap']);
            Route::post('/pos/checkout', [PosController::class, 'checkout']);

            Route::get('/sales', [SaleController::class, 'index']);
            Route::get('/sales/{sale}', [SaleController::class, 'show']);
        });

        // Void & Refund (Admin, Manager)
        Route::middleware('role:admin,manager')->group(function () {
            Route::post('/sales/{sale}/void', [SaleController::class, 'void']);
            Route::post('/sales/{sale}/refund', [SaleController::class, 'refund']);
        });

        // Catalog, Inventory, Suppliers & Purchases (Admin, Manager, Inventory Staff)
        Route::middleware('role:admin,manager,inventory_staff')->group(function () {
            Route::get('/products', [CatalogController::class, 'products']);
            Route::post('/products', [CatalogController::class, 'storeProduct']);
            Route::put('/products/{product}', [CatalogController::class, 'updateProduct']);
            Route::get('/categories', [CatalogController::class, 'categories']);
            Route::get('/brands', [CatalogController::class, 'brands']);

            Route::get('/inventory', [InventoryController::class, 'index']);
            Route::post('/inventory/adjust', [InventoryController::class, 'adjust']);
            Route::get('/inventory/transfers', [InventoryController::class, 'transfers']);
            Route::post('/inventory/transfers', [InventoryController::class, 'storeTransfer']);
            Route::get('/inventory/movements', [InventoryController::class, 'movements']);

            Route::get('/suppliers', [OperationsController::class, 'suppliers']);
            Route::get('/purchases', [OperationsController::class, 'purchases']);
            Route::post('/purchases', [OperationsController::class, 'storePurchase']);
            Route::post('/purchases/{purchase}/receive', [OperationsController::class, 'receivePurchase']);
        });

        // Stores & Reports (Admin, Manager)
        Route::middleware('role:admin,manager')->group(function () {
            Route::get('/stores', [OperationsController::class, 'stores']);
            Route::get('/stores/{store}', [OperationsController::class, 'showStore']);
            Route::get('/reports', [OperationsController::class, 'reports']);
        });

        // Settings (Admin only)
        Route::middleware('role:admin')->group(function () {
            Route::get('/settings', [OperationsController::class, 'settings']);
            Route::put('/settings', [OperationsController::class, 'updateSettings']);
        });
    });
});
