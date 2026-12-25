<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PosController extends Controller
{
    public function __construct(private readonly SaleService $saleService) {}

    public function bootstrap(Request $request): JsonResponse
    {
        $user = $request->user();
        $stores = $user->accessibleStoresQuery()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'address', 'phone']);

        $selectedStoreId = $request->integer('store_id') ?: ($stores->first()?->id);
        if ($selectedStoreId && ! $stores->contains('id', $selectedStoreId)) {
            abort(403, 'Unauthorized store access.');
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
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'barcode' => $product->barcode,
                'category_id' => $product->category_id,
                'category_name' => $product->category?->name ?? 'Uncategorized',
                'brand_name' => $product->brand?->name ?? '',
                'selling_price' => (float) $product->selling_price,
                'purchase_price' => (float) $product->purchase_price,
                'unit' => $product->unit,
                'image' => $product->image,
                'stock' => (int) ($inventoryMap[$product->id] ?? 0),
                'low_stock_threshold' => (int) $product->low_stock_threshold,
            ])
            ->values();

        $paymentMethods = PaymentMethod::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'requires_reference']);

        return response()->json([
            'stores' => $stores,
            'selected_store_id' => $selectedStoreId,
            'products' => $products,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'payment_methods' => $paymentMethods,
            'settings' => Setting::allWithDefaults(),
        ]);
    }

    public function checkout(Request $request): JsonResponse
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
        abort_unless($user->canAccessStore($store), 403, 'Unauthorized store access.');

        $sale = $this->saleService->createSale($store, $user, $validated);

        return response()->json([
            'message' => "Sale {$sale->transaction_number} completed.",
            'sale' => $sale,
            'settings' => Setting::allWithDefaults(),
        ], 201);
    }
}
