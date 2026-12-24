<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $search = trim((string) $request->string('search'));

        $stores = $user->accessibleStoresQuery()
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%")
                        ->orWhere('address', 'like', "%{$search}%");
                });
            })
            ->withCount(['users', 'inventories'])
            ->withSum(['sales as total_sales_amount' => function ($query): void {
                $query->where('status', Sale::STATUS_COMPLETED);
            }], 'total_amount')
            ->withSum('inventories as total_stock_units', 'quantity')
            ->orderBy('name')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Stores/Index', [
            'stores' => $stores,
            'filters' => [
                'search' => $search,
            ],
            'canCreate' => $user->isAdmin(),
        ]);
    }

    public function create(Request $request): Response
    {
        abort_unless($request->user()->isAdmin(), 403);

        $employees = User::query()
            ->where('role', '!=', User::ROLE_ADMIN)
            ->orderBy('name')
            ->get(['id', 'name', 'username', 'role', 'is_active']);

        return Inertia::render('Stores/Form', [
            'store' => null,
            'employees' => $employees,
            'assignedUserIds' => [],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->isAdmin(), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'code' => ['required', 'string', 'max:30', 'unique:stores,code'],
            'address' => ['required', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:150'],
            'is_active' => ['boolean'],
            'user_ids' => ['array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $store = Store::create([
            'name' => $validated['name'],
            'code' => strtoupper(trim($validated['code'])),
            'address' => $validated['address'],
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        if (! empty($validated['user_ids'])) {
            $store->users()->sync($validated['user_ids']);
        }

        return redirect()->route('stores.index')->with('success', "Store {$store->name} created successfully.");
    }

    public function show(Request $request, Store $store): Response
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($store), 403);

        $store->load(['users' => function ($query): void {
            $query->orderBy('name');
        }]);

        $inventory = StoreInventory::query()
            ->with(['product.category', 'product.brand'])
            ->where('store_id', $store->id)
            ->orderBy('quantity')
            ->paginate(15, ['*'], 'inventory_page')
            ->withQueryString();

        $recentSales = Sale::query()
            ->with(['user:id,name', 'payments.paymentMethod:id,name'])
            ->where('store_id', $store->id)
            ->latest('sold_at')
            ->limit(10)
            ->get();

        $completedSalesQuery = Sale::query()
            ->where('store_id', $store->id)
            ->where('status', Sale::STATUS_COMPLETED);

        $lowStockCount = StoreInventory::query()
            ->join('products', 'products.id', '=', 'store_inventories.product_id')
            ->where('store_inventories.store_id', $store->id)
            ->whereRaw('store_inventories.quantity <= COALESCE(store_inventories.reorder_level, products.low_stock_threshold)')
            ->count();

        $stats = [
            'total_sales' => (float) (clone $completedSalesQuery)->sum('total_amount'),
            'today_sales' => (float) (clone $completedSalesQuery)->whereDate('sold_at', now()->toDateString())->sum('total_amount'),
            'transaction_count' => (int) (clone $completedSalesQuery)->count(),
            'total_skus' => (int) StoreInventory::query()->where('store_id', $store->id)->count(),
            'total_units' => (int) StoreInventory::query()->where('store_id', $store->id)->sum('quantity'),
            'low_stock_count' => $lowStockCount,
        ];

        $assignableEmployees = User::query()
            ->where('role', '!=', User::ROLE_ADMIN)
            ->when(! $user->isAdmin(), function ($query): void {
                $query->whereIn('role', [User::ROLE_CASHIER, User::ROLE_INVENTORY_STAFF]);
            })
            ->orderBy('name')
            ->get(['id', 'name', 'username', 'role', 'is_active']);

        return Inertia::render('Stores/Show', [
            'store' => $store,
            'stats' => $stats,
            'inventory' => $inventory,
            'recentSales' => $recentSales,
            'assignableEmployees' => $assignableEmployees,
            'canEdit' => $user->isAdmin() || $user->isManager(),
            'canDelete' => $user->isAdmin(),
        ]);
    }

    public function edit(Request $request, Store $store): Response
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($store), 403);

        $employees = User::query()
            ->where('role', '!=', User::ROLE_ADMIN)
            ->when(! $user->isAdmin(), function ($query): void {
                $query->whereIn('role', [User::ROLE_CASHIER, User::ROLE_INVENTORY_STAFF]);
            })
            ->orderBy('name')
            ->get(['id', 'name', 'username', 'role', 'is_active']);

        return Inertia::render('Stores/Form', [
            'store' => $store,
            'employees' => $employees,
            'assignedUserIds' => $store->users()->pluck('users.id')->map(fn ($id) => (int) $id)->all(),
        ]);
    }

    public function update(Request $request, Store $store): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($store), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'code' => ['required', 'string', 'max:30', 'unique:stores,code,'.$store->id],
            'address' => ['required', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:150'],
            'is_active' => ['boolean'],
            'user_ids' => ['array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
        ]);

        DB::transaction(function () use ($user, $store, $validated): void {
            $store->update([
                'name' => $validated['name'],
                'code' => strtoupper(trim($validated['code'])),
                'address' => $validated['address'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'is_active' => $validated['is_active'] ?? $store->is_active,
            ]);

            if (array_key_exists('user_ids', $validated)) {
                $requestedIds = $validated['user_ids'] ?? [];
                if ($user->isAdmin()) {
                    $store->users()->sync($requestedIds);
                } else {
                    // Managers keep existing managers intact while syncing staff (cashier/inventory_staff).
                    $existingManagerIds = $store->users()
                        ->whereIn('role', [User::ROLE_ADMIN, User::ROLE_MANAGER])
                        ->pluck('users.id')
                        ->all();

                    $allowedStaffIds = User::query()
                        ->whereIn('id', $requestedIds)
                        ->whereIn('role', [User::ROLE_CASHIER, User::ROLE_INVENTORY_STAFF])
                        ->pluck('id')
                        ->all();

                    $store->users()->sync(array_values(array_unique(array_merge($existingManagerIds, $allowedStaffIds))));
                }
            }
        });

        return redirect()->route('stores.show', $store)->with('success', "Store {$store->name} updated successfully.");
    }

    public function syncEmployees(Request $request, Store $store): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($store), 403);

        $validated = $request->validate([
            'user_ids' => ['array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $requestedIds = $validated['user_ids'] ?? [];

        if ($user->isAdmin()) {
            $store->users()->sync($requestedIds);
        } else {
            $existingManagerIds = $store->users()
                ->whereIn('role', [User::ROLE_ADMIN, User::ROLE_MANAGER])
                ->pluck('users.id')
                ->all();

            $allowedStaffIds = User::query()
                ->whereIn('id', $requestedIds)
                ->whereIn('role', [User::ROLE_CASHIER, User::ROLE_INVENTORY_STAFF])
                ->pluck('id')
                ->all();

            $store->users()->sync(array_values(array_unique(array_merge($existingManagerIds, $allowedStaffIds))));
        }

        return back()->with('success', 'Store employee assignments updated.');
    }

    public function destroy(Request $request, Store $store): RedirectResponse
    {
        abort_unless($request->user()->isAdmin(), 403);

        if ($store->sales()->exists() || $store->purchases()->exists()) {
            return back()->with('error', 'Cannot delete a store with existing sales or purchases. Deactivate it instead.');
        }

        $store->delete();

        return redirect()->route('stores.index')->with('success', 'Store deleted successfully.');
    }
}
