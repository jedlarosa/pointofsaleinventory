<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Services\SaleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function __construct(private readonly SaleService $saleService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $stores = $user->accessibleStoresQuery()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'address', 'phone']);

        $selectedStoreId = $request->integer('store_id') ?: ($stores->first()?->id);
        if ($selectedStoreId && ! $stores->contains('id', $selectedStoreId)) {
            abort(403);
        }

        $inventoryMap = $selectedStoreId
            ? StoreInventory::query()
                ->where('store_id', $selectedStoreId)
                ->pluck('quantity', 'product_id')
                ->all()
            : [];

        $products = Product::query()
            ->with(['category:id,name', 'brand:id,name'])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(function (Product $product) use ($inventoryMap): array {
                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'barcode' => $product->barcode,
                    'category_id' => $product->category_id,
                    'category_name' => $product->category?->name ?? 'Uncategorized',
                    'brand_name' => $product->brand?->name ?? '',
                    'selling_price' => (float) $product->selling_price,
                    'unit' => $product->unit,
                    'image' => $product->image,
                    'stock' => (int) ($inventoryMap[$product->id] ?? 0),
                    'low_stock_threshold' => (int) $product->low_stock_threshold,
                ];
            })
            ->values();

        $paymentMethods = PaymentMethod::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'requires_reference']);

        return Inertia::render('Pos/Index', [
            'stores' => $stores,
            'selectedStoreId' => $selectedStoreId,
            'products' => $products,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'paymentMethods' => $paymentMethods,
            'posSettings' => Setting::allWithDefaults(),
        ]);
    }

    public function checkout(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'store_id' => ['required', 'integer', 'exists:stores,id'],
            'customer_name' => ['nullable', 'string', 'max:150'],
            'discount_type' => ['required', 'in:fixed,percent'],
            'discount_value' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
            'payments' => ['required', 'array', 'min:1'],
            'payments.*.payment_method_id' => ['required', 'integer', 'exists:payment_methods,id'],
            'payments.*.amount' => ['required', 'numeric', 'min:0.01'],
            'payments.*.reference_number' => ['nullable', 'string', 'max:100'],
        ]);

        $store = Store::query()->where('is_active', true)->findOrFail($validated['store_id']);
        abort_unless($user->canAccessStore($store), 403);

        $sale = $this->saleService->createSale($store, $user, $validated);

        return redirect()
            ->route('sales.receipt', $sale)
            ->with('success', "Sale {$sale->transaction_number} completed successfully.");
    }
}
