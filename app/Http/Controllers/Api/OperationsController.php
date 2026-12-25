<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentMethod;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Models\Supplier;
use App\Services\PurchaseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class OperationsController extends Controller
{
    public function __construct(private readonly PurchaseService $purchaseService) {}

    public function stores(Request $request): JsonResponse
    {
        $stores = $request->user()
            ->accessibleStoresQuery()
            ->withCount(['users', 'inventories'])
            ->withSum(['sales as total_sales_amount' => function ($query): void {
                $query->where('status', Sale::STATUS_COMPLETED);
            }], 'total_amount')
            ->withSum('inventories as total_stock_units', 'quantity')
            ->orderBy('name')
            ->get();

        return response()->json(['stores' => $stores]);
    }

    public function showStore(Request $request, Store $store): JsonResponse
    {
        abort_unless($request->user()->canAccessStore($store), 403);

        $store->load(['users:id,name,username,role,is_active']);

        $inventory = StoreInventory::query()
            ->with('product:id,name,sku,selling_price,unit,low_stock_threshold')
            ->where('store_id', $store->id)
            ->orderBy('quantity')
            ->get();

        return response()->json([
            'store' => $store,
            'inventory' => $inventory,
        ]);
    }

    public function suppliers(): JsonResponse
    {
        $suppliers = Supplier::query()
            ->withCount('purchases')
            ->withSum('purchases as total_purchased', 'total_cost')
            ->orderBy('name')
            ->get();

        return response()->json(['suppliers' => $suppliers]);
    }

    public function purchases(Request $request): JsonResponse
    {
        $accessibleIds = $request->user()->accessibleStoreIds();

        $purchases = Purchase::query()
            ->with(['store:id,name,code', 'supplier:id,name', 'user:id,name', 'items.product:id,name,sku,unit'])
            ->whereIn('store_id', $accessibleIds)
            ->latest('purchase_date')
            ->latest('id')
            ->paginate($request->integer('per_page', 20));

        return response()->json($purchases);
    }

    public function storePurchase(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'store_id' => ['required', 'integer', 'exists:stores,id'],
            'supplier_id' => ['required', 'integer', 'exists:suppliers,id'],
            'purchase_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'receive_now' => ['boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity_ordered' => ['required', 'integer', 'min:1'],
            'items.*.unit_cost' => ['required', 'numeric', 'min:0'],
        ]);

        $store = Store::query()->findOrFail($validated['store_id']);
        abort_unless($user->canAccessStore($store), 403);

        $supplier = Supplier::query()->findOrFail($validated['supplier_id']);
        $purchase = $this->purchaseService->createPurchase($store, $supplier, $user, $validated);

        return response()->json([
            'message' => "Purchase order {$purchase->purchase_number} created.",
            'purchase' => $purchase,
        ], 201);
    }

    public function receivePurchase(Request $request, Purchase $purchase): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($purchase->store_id), 403);

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'exists:purchase_items,id'],
            'items.*.quantity_to_receive' => ['required', 'integer', 'min:0'],
        ]);

        $map = [];
        foreach ($validated['items'] as $row) {
            $map[(int) $row['id']] = (int) $row['quantity_to_receive'];
        }

        $updated = $this->purchaseService->receiveItems($purchase, $user, $map);

        return response()->json([
            'message' => "Stock received for {$updated->purchase_number}.",
            'purchase' => $updated,
        ]);
    }

    public function reports(Request $request): JsonResponse
    {
        $user = $request->user();
        $stores = $user->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']);
        $accessibleIds = $stores->pluck('id')->all();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $scopedIds = $selectedStoreId ? [$selectedStoreId] : $accessibleIds;
        $dateFrom = Carbon::parse($request->string('date_from')->toString() ?: now()->subDays(29)->toDateString())->startOfDay();
        $dateTo = Carbon::parse($request->string('date_to')->toString() ?: now()->toDateString())->endOfDay();

        $sales = Sale::query()
            ->with('items:id,sale_id,quantity,cost_price,line_total')
            ->whereIn('store_id', $scopedIds)
            ->where('status', Sale::STATUS_COMPLETED)
            ->whereBetween('sold_at', [$dateFrom, $dateTo])
            ->get();

        $revenue = round((float) $sales->sum('total_amount'), 2);
        $cogs = round((float) $sales->sum(fn ($s) => $s->items->sum(fn ($i) => (float) $i->cost_price * (int) $i->quantity)), 2);
        $grossProfit = round($revenue - $cogs, 2);

        $bestSellers = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->whereIn('sales.store_id', $scopedIds)
            ->where('sales.status', Sale::STATUS_COMPLETED)
            ->whereBetween('sales.sold_at', [$dateFrom, $dateTo])
            ->select([
                'sale_items.product_id',
                'sale_items.sku',
                'sale_items.product_name',
                DB::raw('SUM(sale_items.quantity) as units_sold'),
                DB::raw('SUM(sale_items.line_total) as revenue'),
            ])
            ->groupBy('sale_items.product_id', 'sale_items.sku', 'sale_items.product_name')
            ->orderByDesc('units_sold')
            ->limit(15)
            ->get();

        return response()->json([
            'date_from' => $dateFrom->toDateString(),
            'date_to' => $dateTo->toDateString(),
            'summary' => [
                'transactions' => $sales->count(),
                'total_revenue' => $revenue,
                'total_cogs' => $cogs,
                'gross_profit' => $grossProfit,
                'margin_percent' => $revenue > 0 ? round(($grossProfit / $revenue) * 100, 2) : 0.0,
                'total_tax' => round((float) $sales->sum('tax_amount'), 2),
                'total_discount' => round((float) $sales->sum('discount_amount'), 2),
            ],
            'sales_by_store' => $stores->map(function ($store) use ($sales): array {
                $bucket = $sales->where('store_id', $store->id);

                return [
                    'store_id' => $store->id,
                    'store_code' => $store->code,
                    'store_name' => $store->name,
                    'transactions' => $bucket->count(),
                    'total_sales' => round((float) $bucket->sum('total_amount'), 2),
                ];
            })->values(),
            'best_sellers' => $bestSellers,
        ]);
    }

    public function settings(): JsonResponse
    {
        return response()->json([
            'settings' => Setting::allWithDefaults(),
            'payment_methods' => PaymentMethod::query()->orderBy('sort_order')->orderBy('name')->get(),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:150'],
            'business_address' => ['required', 'string', 'max:500'],
            'business_phone' => ['nullable', 'string', 'max:60'],
            'business_tin' => ['nullable', 'string', 'max:60'],
            'vat_enabled' => ['boolean'],
            'vat_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'vat_inclusive' => ['boolean'],
            'allow_negative_stock' => ['boolean'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:500'],
        ]);

        Setting::setMany($validated);

        return response()->json([
            'message' => 'Settings updated successfully.',
            'settings' => Setting::allWithDefaults(),
        ]);
    }
}
