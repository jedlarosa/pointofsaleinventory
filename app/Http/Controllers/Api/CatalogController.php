<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Store;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CatalogController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function products(Request $request): JsonResponse
    {
        $accessibleStoreIds = $request->user()->accessibleStoreIds();
        $search = trim((string) $request->string('search'));
        $categoryId = $request->integer('category_id') ?: null;
        $brandId = $request->integer('brand_id') ?: null;

        $products = Product::query()
            ->with([
                'category:id,name',
                'brand:id,name',
                'inventories' => function ($query) use ($accessibleStoreIds): void {
                    $query->whereIn('store_id', $accessibleStoreIds)->with('store:id,name,code');
                },
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhere('barcode', 'like', "%{$search}%");
                });
            })
            ->when($categoryId, fn ($q) => $q->where('category_id', $categoryId))
            ->when($brandId, fn ($q) => $q->where('brand_id', $brandId))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 30));

        $products->getCollection()->transform(function (Product $product): Product {
            $product->setAttribute('total_stock', (int) $product->inventories->sum('quantity'));

            return $product;
        });

        return response()->json($products);
    }

    public function storeProduct(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'sku' => ['required', 'string', 'max:80', 'unique:products,sku'],
            'barcode' => ['nullable', 'string', 'max:100', 'unique:products,barcode'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'description' => ['nullable', 'string', 'max:1000'],
            'purchase_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'low_stock_threshold' => ['required', 'integer', 'min:0'],
            'unit' => ['required', 'string', 'max:30'],
            'is_active' => ['boolean'],
            'initial_stocks' => ['array'],
            'initial_stocks.*.store_id' => ['required', 'integer', 'exists:stores,id'],
            'initial_stocks.*.quantity' => ['required', 'integer', 'min:0'],
        ]);

        $product = DB::transaction(function () use ($user, $validated): Product {
            $created = Product::create([
                'name' => $validated['name'],
                'sku' => strtoupper(trim($validated['sku'])),
                'barcode' => filled($validated['barcode'] ?? null) ? trim((string) $validated['barcode']) : null,
                'category_id' => $validated['category_id'] ?? null,
                'brand_id' => $validated['brand_id'] ?? null,
                'description' => $validated['description'] ?? null,
                'purchase_price' => $validated['purchase_price'],
                'selling_price' => $validated['selling_price'],
                'low_stock_threshold' => $validated['low_stock_threshold'],
                'unit' => $validated['unit'],
                'is_active' => $validated['is_active'] ?? true,
            ]);

            foreach ($validated['initial_stocks'] ?? [] as $row) {
                $qty = (int) $row['quantity'];
                $store = Store::query()->findOrFail($row['store_id']);

                if (! $user->canAccessStore($store) || $qty <= 0) {
                    continue;
                }

                $this->inventoryService->adjustStock(
                    store: $store,
                    product: $created,
                    user: $user,
                    quantityChange: $qty,
                    type: StockMovement::TYPE_INITIAL_STOCK,
                    notes: 'Initial stock created via API',
                    reorderLevel: (int) $validated['low_stock_threshold'],
                );
            }

            return $created->load(['category:id,name', 'brand:id,name', 'inventories.store:id,name,code']);
        });

        return response()->json([
            'message' => 'Product created successfully.',
            'product' => $product,
        ], 201);
    }

    public function updateProduct(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'sku' => ['required', 'string', 'max:80', 'unique:products,sku,'.$product->id],
            'barcode' => ['nullable', 'string', 'max:100', 'unique:products,barcode,'.$product->id],
            'category_id' => ['nullable', 'exists:categories,id'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'description' => ['nullable', 'string', 'max:1000'],
            'purchase_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'low_stock_threshold' => ['required', 'integer', 'min:0'],
            'unit' => ['required', 'string', 'max:30'],
            'is_active' => ['boolean'],
        ]);

        $product->update([
            'name' => $validated['name'],
            'sku' => strtoupper(trim($validated['sku'])),
            'barcode' => filled($validated['barcode'] ?? null) ? trim((string) $validated['barcode']) : null,
            'category_id' => $validated['category_id'] ?? null,
            'brand_id' => $validated['brand_id'] ?? null,
            'description' => $validated['description'] ?? null,
            'purchase_price' => $validated['purchase_price'],
            'selling_price' => $validated['selling_price'],
            'low_stock_threshold' => $validated['low_stock_threshold'],
            'unit' => $validated['unit'],
            'is_active' => $validated['is_active'] ?? $product->is_active,
        ]);

        return response()->json([
            'message' => 'Product updated successfully.',
            'product' => $product->fresh(['category:id,name', 'brand:id,name']),
        ]);
    }

    public function categories(): JsonResponse
    {
        return response()->json([
            'categories' => Category::query()->withCount('products')->orderBy('name')->get(),
        ]);
    }

    public function brands(): JsonResponse
    {
        return response()->json([
            'brands' => Brand::query()->withCount('products')->orderBy('name')->get(),
        ]);
    }
}
