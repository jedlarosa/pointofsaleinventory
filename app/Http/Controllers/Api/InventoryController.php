<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockTransfer;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $accessibleIds = $user->accessibleStoreIds();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403, 'Unauthorized store access.');
        }

        $search = trim((string) $request->string('search'));
        $lowStockOnly = $request->boolean('low_stock');

        $inventories = StoreInventory::query()
            ->select('store_inventories.*')
            ->join('products', 'products.id', '=', 'store_inventories.product_id')
            ->with(['store:id,name,code', 'product.category:id,name', 'product.brand:id,name'])
            ->whereIn('store_inventories.store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('products.name', 'like', "%{$search}%")
                        ->orWhere('products.sku', 'like', "%{$search}%")
                        ->orWhere('products.barcode', 'like', "%{$search}%");
                });
            })
            ->when($lowStockOnly, function ($query): void {
                $query->whereRaw('store_inventories.quantity <= COALESCE(store_inventories.reorder_level, products.low_stock_threshold)');
            })
            ->orderBy('store_inventories.quantity')
            ->orderBy('products.name')
            ->paginate($request->integer('per_page', 30));

        return response()->json($inventories);
    }

    public function adjust(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'store_id' => ['required', 'integer', 'exists:stores,id'],
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'direction' => ['required', 'in:in,out'],
            'quantity' => ['required', 'integer', 'min:1'],
            'reorder_level' => ['nullable', 'integer', 'min:0'],
            'notes' => ['required', 'string', 'max:500'],
        ]);

        $store = Store::query()->findOrFail($validated['store_id']);
        abort_unless($user->canAccessStore($store), 403, 'Unauthorized store access.');

        $product = Product::query()->findOrFail($validated['product_id']);
        $delta = $validated['direction'] === 'in'
            ? (int) $validated['quantity']
            : -(int) $validated['quantity'];

        $movement = $this->inventoryService->adjustStock(
            store: $store,
            product: $product,
            user: $user,
            quantityChange: $delta,
            type: $validated['direction'] === 'in'
                ? StockMovement::TYPE_ADJUSTMENT_IN
                : StockMovement::TYPE_ADJUSTMENT_OUT,
            notes: $validated['notes'],
            reorderLevel: isset($validated['reorder_level']) && $validated['reorder_level'] !== ''
                ? (int) $validated['reorder_level']
                : null,
        );

        return response()->json([
            'message' => "Stock adjusted for {$product->name} at {$store->name}.",
            'movement' => $movement->load(['store:id,name,code', 'product:id,name,sku', 'user:id,name']),
        ], 201);
    }

    public function transfers(Request $request): JsonResponse
    {
        $accessibleIds = $request->user()->accessibleStoreIds();

        $transfers = StockTransfer::query()
            ->with(['fromStore:id,name,code', 'toStore:id,name,code', 'user:id,name', 'items.product:id,name,sku'])
            ->where(function ($query) use ($accessibleIds): void {
                $query->whereIn('from_store_id', $accessibleIds)
                    ->orWhereIn('to_store_id', $accessibleIds);
            })
            ->latest('transferred_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json($transfers);
    }

    public function storeTransfer(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'from_store_id' => ['required', 'integer', 'exists:stores,id'],
            'to_store_id' => ['required', 'integer', 'exists:stores,id', 'different:from_store_id'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $fromStore = Store::query()->findOrFail($validated['from_store_id']);
        $toStore = Store::query()->findOrFail($validated['to_store_id']);
        abort_unless($user->canAccessStore($fromStore) && $user->canAccessStore($toStore), 403);

        $transfer = $this->inventoryService->transferStock(
            fromStore: $fromStore,
            toStore: $toStore,
            items: $validated['items'],
            user: $user,
            notes: $validated['notes'] ?? null,
        );

        return response()->json([
            'message' => "Transfer {$transfer->transfer_number} completed.",
            'transfer' => $transfer,
        ], 201);
    }

    public function movements(Request $request): JsonResponse
    {
        $accessibleIds = $request->user()->accessibleStoreIds();
        $selectedStoreId = $request->integer('store_id') ?: null;

        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403, 'Unauthorized store access.');
        }

        $movements = StockMovement::query()
            ->with(['store:id,name,code', 'product:id,name,sku', 'user:id,name'])
            ->whereIn('store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->string('type')->toString()))
            ->latest('id')
            ->paginate($request->integer('per_page', 30));

        return response()->json($movements);
    }
}
