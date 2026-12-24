<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\StoreInventory;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class Dashboard extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $accessibleStores = $user->accessibleStoresQuery()
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'is_active']);

        $accessibleIds = $accessibleStores->pluck('id')->all();
        $selectedStoreId = $request->integer('store_id') ?: null;

        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $scopedStoreIds = $selectedStoreId ? [$selectedStoreId] : $accessibleIds;

        $completedSalesQuery = Sale::query()
            ->whereIn('store_id', $scopedStoreIds)
            ->where('status', Sale::STATUS_COMPLETED);

        $totalSales = (float) (clone $completedSalesQuery)->sum('total_amount');
        $todaySales = (float) (clone $completedSalesQuery)
            ->whereDate('sold_at', now()->toDateString())
            ->sum('total_amount');
        $todayTransactions = (int) (clone $completedSalesQuery)
            ->whereDate('sold_at', now()->toDateString())
            ->count();

        $totalProducts = (int) Product::query()->where('is_active', true)->count();
        $totalStores = $accessibleStores->where('is_active', true)->count();

        $lowStockItems = StoreInventory::query()
            ->select('store_inventories.*')
            ->join('products', 'products.id', '=', 'store_inventories.product_id')
            ->with(['store:id,name,code', 'product:id,name,sku,unit,low_stock_threshold'])
            ->whereIn('store_inventories.store_id', $scopedStoreIds)
            ->where('products.is_active', true)
            ->whereRaw('store_inventories.quantity <= COALESCE(store_inventories.reorder_level, products.low_stock_threshold)')
            ->orderBy('store_inventories.quantity')
            ->limit(8)
            ->get();

        $lowStockCount = StoreInventory::query()
            ->join('products', 'products.id', '=', 'store_inventories.product_id')
            ->whereIn('store_inventories.store_id', $scopedStoreIds)
            ->where('products.is_active', true)
            ->whereRaw('store_inventories.quantity <= COALESCE(store_inventories.reorder_level, products.low_stock_threshold)')
            ->count();

        $recentTransactions = Sale::query()
            ->with(['store:id,name,code', 'user:id,name', 'payments.paymentMethod:id,name'])
            ->withCount('items')
            ->whereIn('store_id', $scopedStoreIds)
            ->latest('sold_at')
            ->limit(8)
            ->get();

        // Last 7 days daily sales trend
        $startDate = now()->subDays(6)->startOfDay();
        $weekSales = (clone $completedSalesQuery)
            ->where('sold_at', '>=', $startDate)
            ->get(['total_amount', 'sold_at']);

        $dailyLabels = [];
        $dailyTotals = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i);
            $dateKey = $date->toDateString();
            $dailyLabels[] = $date->format('M d');
            $dailyTotals[] = round(
                (float) $weekSales
                    ->filter(fn (Sale $sale) => $sale->sold_at->toDateString() === $dateKey)
                    ->sum('total_amount'),
                2
            );
        }

        // Sales breakdown by store
        $salesByStore = $accessibleStores->map(function ($store) {
            $storeTotal = (float) Sale::query()
                ->where('store_id', $store->id)
                ->where('status', Sale::STATUS_COMPLETED)
                ->sum('total_amount');

            $storeToday = (float) Sale::query()
                ->where('store_id', $store->id)
                ->where('status', Sale::STATUS_COMPLETED)
                ->whereDate('sold_at', now()->toDateString())
                ->sum('total_amount');

            return [
                'id' => $store->id,
                'name' => $store->name,
                'code' => $store->code,
                'total_sales' => round($storeTotal, 2),
                'today_sales' => round($storeToday, 2),
            ];
        })->values();

        return Inertia::render('Dashboard', [
            'stores' => $accessibleStores,
            'selectedStoreId' => $selectedStoreId ? (string) $selectedStoreId : '',
            'metrics' => [
                'total_sales' => round($totalSales, 2),
                'today_sales' => round($todaySales, 2),
                'today_transactions' => $todayTransactions,
                'total_products' => $totalProducts,
                'low_stock_count' => $lowStockCount,
                'total_stores' => $totalStores,
            ],
            'salesTrend' => [
                'labels' => $dailyLabels,
                'totals' => $dailyTotals,
            ],
            'salesByStore' => $salesByStore,
            'lowStockItems' => $lowStockItems,
            'recentTransactions' => $recentTransactions,
        ]);
    }
}
