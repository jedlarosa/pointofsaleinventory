<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockTransfer;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $accessibleStores = $user->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code', 'is_active']);
        $accessibleIds = $accessibleStores->pluck('id')->all();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $search = trim((string) $request->string('search'));
        $categoryId = $request->integer('category_id') ?: null;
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
            ->when($categoryId, fn ($q) => $q->where('products.category_id', $categoryId))
            ->when($lowStockOnly, function ($query): void {
                $query->whereRaw('store_inventories.quantity <= COALESCE(store_inventories.reorder_level, products.low_stock_threshold)');
            })
            ->orderBy('store_inventories.quantity')
            ->orderBy('products.name')
            ->paginate(20)
            ->withQueryString();

        $lowStockCount = StoreInventory::query()
            ->join('products', 'products.id', '=', 'store_inventories.product_id')
            ->whereIn('store_inventories.store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->whereRaw('store_inventories.quantity <= COALESCE(store_inventories.reorder_level, products.low_stock_threshold)')
            ->count();

        $products = Product::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'unit', 'low_stock_threshold']);

        return Inertia::render('Inventory/Index', [
            'inventories' => $inventories,
            'stores' => $accessibleStores,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'products' => $products,
            'lowStockCount' => $lowStockCount,
            'filters' => [
                'store_id' => $selectedStoreId ? (string) $selectedStoreId : '',
                'category_id' => $categoryId ? (string) $categoryId : '',
                'search' => $search,
                'low_stock' => $lowStockOnly,
            ],
        ]);
    }

    public function adjust(Request $request): RedirectResponse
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
        abort_unless($user->canAccessStore($store), 403);

        $product = Product::query()->findOrFail($validated['product_id']);
        $delta = $validated['direction'] === 'in'
            ? (int) $validated['quantity']
            : -(int) $validated['quantity'];

        $type = $validated['direction'] === 'in'
            ? StockMovement::TYPE_ADJUSTMENT_IN
            : StockMovement::TYPE_ADJUSTMENT_OUT;

        $this->inventoryService->adjustStock(
            store: $store,
            product: $product,
            user: $user,
            quantityChange: $delta,
            type: $type,
            notes: $validated['notes'],
            reorderLevel: isset($validated['reorder_level']) && $validated['reorder_level'] !== ''
                ? (int) $validated['reorder_level']
                : null,
        );

        return back()->with('success', "Stock adjusted for {$product->name} at {$store->name}.");
    }

    public function transfers(Request $request): Response
    {
        $user = $request->user();
        $accessibleStores = $user->accessibleStoresQuery()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'code']);
        $accessibleIds = $accessibleStores->pluck('id')->all();

        $transfers = StockTransfer::query()
            ->with(['fromStore:id,name,code', 'toStore:id,name,code', 'user:id,name', 'items.product:id,name,sku'])
            ->where(function ($query) use ($accessibleIds): void {
                $query->whereIn('from_store_id', $accessibleIds)
                    ->orWhereIn('to_store_id', $accessibleIds);
            })
            ->latest('transferred_at')
            ->paginate(15)
            ->withQueryString();

        $products = Product::query()
            ->where('is_active', true)
            ->with(['inventories' => function ($query) use ($accessibleIds): void {
                $query->whereIn('store_id', $accessibleIds);
            }])
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'unit']);

        return Inertia::render('Inventory/Transfers', [
            'transfers' => $transfers,
            'stores' => $accessibleStores,
            'products' => $products,
        ]);
    }

    public function storeTransfer(Request $request): RedirectResponse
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

        return back()->with('success', "Transfer {$transfer->transfer_number} completed.");
    }

    public function movements(Request $request): Response
    {
        $user = $request->user();
        $accessibleStores = $user->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']);
        $accessibleIds = $accessibleStores->pluck('id')->all();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $productId = $request->integer('product_id') ?: null;
        $type = trim((string) $request->string('type'));
        $dateFrom = trim((string) $request->string('date_from'));
        $dateTo = trim((string) $request->string('date_to'));

        $movements = StockMovement::query()
            ->with(['store:id,name,code', 'product:id,name,sku', 'user:id,name'])
            ->whereIn('store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->when($productId, fn ($q) => $q->where('product_id', $productId))
            ->when($type !== '', fn ($q) => $q->where('type', $type))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('created_at', '<=', $dateTo))
            ->latest('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('Inventory/Movements', [
            'movements' => $movements,
            'stores' => $accessibleStores,
            'products' => Product::query()->orderBy('name')->get(['id', 'name', 'sku']),
            'filters' => [
                'store_id' => $selectedStoreId ? (string) $selectedStoreId : '',
                'product_id' => $productId ? (string) $productId : '',
                'type' => $type,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }
}
