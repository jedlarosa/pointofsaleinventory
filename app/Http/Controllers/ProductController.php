<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Store;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $accessibleStoreIds = $user->accessibleStoreIds();

        $search = trim((string) $request->string('search'));
        $categoryId = $request->integer('category_id') ?: null;
        $brandId = $request->integer('brand_id') ?: null;
        $status = $request->string('status')->toString();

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
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        $products->getCollection()->transform(function (Product $product): Product {
            $product->setAttribute('total_stock', (int) $product->inventories->sum('quantity'));

            return $product;
        });

        return Inertia::render('Products/Index', [
            'products' => $products,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'brands' => Brand::query()->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'search' => $search,
                'category_id' => $categoryId ? (string) $categoryId : '',
                'brand_id' => $brandId ? (string) $brandId : '',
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

        return Inertia::render('Products/Form', [
            'product' => null,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'brands' => Brand::query()->orderBy('name')->get(['id', 'name']),
            'stores' => $stores,
            'storeStocks' => [],
        ]);
    }

    public function store(Request $request): RedirectResponse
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
            'image' => ['nullable', 'image', 'max:2048'],
            'initial_stocks' => ['array'],
            'initial_stocks.*.store_id' => ['required', 'integer', 'exists:stores,id'],
            'initial_stocks.*.quantity' => ['required', 'integer', 'min:0'],
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('products', 'public');
        }

        DB::transaction(function () use ($user, $validated, $imagePath): void {
            $product = Product::create([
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
                'image' => $imagePath,
            ]);

            foreach ($validated['initial_stocks'] ?? [] as $row) {
                $qty = (int) $row['quantity'];
                $store = Store::query()->findOrFail($row['store_id']);

                if (! $user->canAccessStore($store) || $qty <= 0) {
                    continue;
                }

                $this->inventoryService->adjustStock(
                    store: $store,
                    product: $product,
                    user: $user,
                    quantityChange: $qty,
                    type: StockMovement::TYPE_INITIAL_STOCK,
                    notes: 'Initial stock on product creation',
                    reorderLevel: (int) $validated['low_stock_threshold'],
                );
            }
        });

        return redirect()->route('products.index')->with('success', 'Product created successfully.');
    }

    public function edit(Request $request, Product $product): Response
    {
        $stores = $request->user()
            ->accessibleStoresQuery()
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        $storeStocks = $product->inventories()
            ->whereIn('store_id', $stores->pluck('id'))
            ->pluck('quantity', 'store_id')
            ->all();

        return Inertia::render('Products/Form', [
            'product' => $product,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'brands' => Brand::query()->orderBy('name')->get(['id', 'name']),
            'stores' => $stores,
            'storeStocks' => $storeStocks,
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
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
            'image' => ['nullable', 'image', 'max:2048'],
        ]);

        $imagePath = $product->image;
        if ($request->hasFile('image')) {
            if ($product->image) {
                Storage::disk('public')->delete($product->image);
            }
            $imagePath = $request->file('image')->store('products', 'public');
        }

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
            'image' => $imagePath,
        ]);

        return redirect()->route('products.index')->with('success', 'Product updated successfully.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        if ($product->saleItems()->exists() || $product->purchaseItems()->exists()) {
            return back()->with('error', 'Cannot delete a product linked to sales or purchases. Deactivate it instead.');
        }

        if ($product->image) {
            Storage::disk('public')->delete($product->image);
        }

        $product->delete();

        return redirect()->route('products.index')->with('success', 'Product deleted successfully.');
    }

    public function taxonomy(): Response
    {
        return Inertia::render('Products/Taxonomy', [
            'categories' => Category::query()->withCount('products')->orderBy('name')->get(),
            'brands' => Brand::query()->withCount('products')->orderBy('name')->get(),
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120', 'unique:categories,name'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        Category::create([
            'name' => trim($validated['name']),
            'slug' => Str::slug($validated['name']),
            'description' => $validated['description'] ?? null,
        ]);

        return back()->with('success', 'Category created successfully.');
    }

    public function destroyCategory(Category $category): RedirectResponse
    {
        $category->delete();

        return back()->with('success', 'Category deleted.');
    }

    public function storeBrand(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120', 'unique:brands,name'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        Brand::create([
            'name' => trim($validated['name']),
            'slug' => Str::slug($validated['name']),
            'description' => $validated['description'] ?? null,
        ]);

        return back()->with('success', 'Brand created successfully.');
    }

    public function destroyBrand(Brand $brand): RedirectResponse
    {
        $brand->delete();

        return back()->with('success', 'Brand deleted.');
    }
}
