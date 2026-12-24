<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Purchase;
use App\Models\Store;
use App\Models\Supplier;
use App\Services\PurchaseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function __construct(private readonly PurchaseService $purchaseService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $accessibleStores = $user->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']);
        $accessibleIds = $accessibleStores->pluck('id')->all();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $supplierId = $request->integer('supplier_id') ?: null;
        $status = trim((string) $request->string('status'));

        $purchases = Purchase::query()
            ->with(['store:id,name,code', 'supplier:id,name', 'user:id,name', 'receivedByUser:id,name'])
            ->withCount('items')
            ->whereIn('store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->when($supplierId, fn ($q) => $q->where('supplier_id', $supplierId))
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('purchase_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Purchases/Index', [
            'purchases' => $purchases,
            'stores' => $accessibleStores,
            'suppliers' => Supplier::query()->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'store_id' => $selectedStoreId ? (string) $selectedStoreId : '',
                'supplier_id' => $supplierId ? (string) $supplierId : '',
                'status' => $status,
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $stores = $request->user()
            ->accessibleStoresQuery()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        return Inertia::render('Purchases/Create', [
            'stores' => $stores,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'products' => Product::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'sku', 'purchase_price', 'unit']),
            'today' => now()->toDateString(),
        ]);
    }

    public function store(Request $request): RedirectResponse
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

        return redirect()
            ->route('purchases.show', $purchase)
            ->with('success', "Purchase order {$purchase->purchase_number} recorded successfully.");
    }

    public function show(Request $request, Purchase $purchase): Response
    {
        abort_unless($request->user()->canAccessStore($purchase->store_id), 403);

        $purchase->load(['store', 'supplier', 'user:id,name', 'receivedByUser:id,name', 'items.product:id,name,sku,unit']);

        return Inertia::render('Purchases/Show', [
            'purchase' => $purchase,
        ]);
    }

    public function receive(Request $request, Purchase $purchase): RedirectResponse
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

        $this->purchaseService->receiveItems($purchase, $user, $map);

        return back()->with('success', "Stock received for {$purchase->purchase_number}.");
    }

    public function cancel(Request $request, Purchase $purchase): RedirectResponse
    {
        abort_unless($request->user()->canAccessStore($purchase->store_id), 403);

        if ($purchase->status !== Purchase::STATUS_ORDERED) {
            return back()->with('error', 'Only pending (ordered) purchase orders can be cancelled.');
        }

        $purchase->update(['status' => Purchase::STATUS_CANCELLED]);

        return back()->with('success', "Purchase order {$purchase->purchase_number} cancelled.");
    }
}
