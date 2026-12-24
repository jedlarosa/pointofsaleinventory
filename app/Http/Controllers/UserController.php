<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $actor = $request->user();
        $accessibleStoreIds = $actor->accessibleStoreIds();

        $search = trim((string) $request->string('search'));
        $roleFilter = trim((string) $request->string('role'));

        $users = User::query()
            ->with(['stores:id,name,code'])
            ->when(! $actor->isAdmin(), function ($query) use ($accessibleStoreIds): void {
                $query->whereIn('role', [User::ROLE_CASHIER, User::ROLE_INVENTORY_STAFF])
                    ->whereHas('stores', fn ($s) => $s->whereIn('stores.id', $accessibleStoreIds));
            })
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($roleFilter !== '', fn ($q) => $q->where('role', $roleFilter))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Users/Index', [
            'users' => $users,
            'roles' => $this->assignableRoles($actor),
            'filters' => [
                'search' => $search,
                'role' => $roleFilter,
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $actor = $request->user();

        return Inertia::render('Users/Form', [
            'managedUser' => null,
            'roles' => $this->assignableRoles($actor),
            'stores' => $actor->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']),
            'assignedStoreIds' => [],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $actor = $request->user();
        $allowedRoles = array_keys($this->assignableRoles($actor));
        $allowedStoreIds = $actor->accessibleStoreIds();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:100', 'unique:users,username'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:50'],
            'role' => ['required', Rule::in($allowedRoles)],
            'password' => ['required', 'string', 'min:6'],
            'is_active' => ['boolean'],
            'profile_picture' => ['nullable', 'image', 'max:2048'],
            'store_ids' => ['array'],
            'store_ids.*' => ['integer', 'exists:stores,id'],
        ]);

        $requestedStoreIds = array_map('intval', $validated['store_ids'] ?? []);
        if (! $actor->isAdmin()) {
            foreach ($requestedStoreIds as $sid) {
                abort_unless(in_array($sid, $allowedStoreIds, true), 403);
            }
            if ($requestedStoreIds === []) {
                return back()->withErrors(['store_ids' => 'Assign at least one store you manage.']);
            }
        }

        $picturePath = null;
        if ($request->hasFile('profile_picture')) {
            $picturePath = $request->file('profile_picture')->store('profile-pictures', 'public');
        }

        $user = User::create([
            'name' => $validated['name'],
            'username' => trim($validated['username']),
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'password' => $validated['password'],
            'is_active' => $validated['is_active'] ?? true,
            'profile_picture' => $picturePath,
        ]);

        if ($user->role !== User::ROLE_ADMIN) {
            $user->stores()->sync($requestedStoreIds);
        }

        return redirect()->route('users.index')->with('success', "User {$user->name} created successfully.");
    }

    public function edit(Request $request, User $user): Response
    {
        $actor = $request->user();
        $this->authorizeManageUser($actor, $user);

        return Inertia::render('Users/Form', [
            'managedUser' => $user,
            'roles' => $this->assignableRoles($actor),
            'stores' => $actor->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']),
            'assignedStoreIds' => $user->stores()->pluck('stores.id')->map(fn ($id) => (int) $id)->all(),
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        $this->authorizeManageUser($actor, $user);

        $allowedRoles = array_keys($this->assignableRoles($actor));
        $allowedStoreIds = $actor->accessibleStoreIds();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:100', 'unique:users,username,'.$user->id],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'phone' => ['nullable', 'string', 'max:50'],
            'role' => ['required', Rule::in($allowedRoles)],
            'password' => ['nullable', 'string', 'min:6'],
            'is_active' => ['boolean'],
            'profile_picture' => ['nullable', 'image', 'max:2048'],
            'store_ids' => ['array'],
            'store_ids.*' => ['integer', 'exists:stores,id'],
        ]);

        $requestedStoreIds = array_map('intval', $validated['store_ids'] ?? []);
        if (! $actor->isAdmin()) {
            foreach ($requestedStoreIds as $sid) {
                abort_unless(in_array($sid, $allowedStoreIds, true), 403);
            }
        }

        $updateData = [
            'name' => $validated['name'],
            'username' => trim($validated['username']),
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'is_active' => $validated['is_active'] ?? $user->is_active,
        ];

        if (filled($validated['password'] ?? null)) {
            $updateData['password'] = $validated['password'];
        }

        if ($request->hasFile('profile_picture')) {
            if ($user->profile_picture) {
                Storage::disk('public')->delete($user->profile_picture);
            }
            $updateData['profile_picture'] = $request->file('profile_picture')->store('profile-pictures', 'public');
        }

        $user->update($updateData);

        if ($user->role === User::ROLE_ADMIN) {
            $user->stores()->sync([]);
        } elseif ($actor->isAdmin()) {
            $user->stores()->sync($requestedStoreIds);
        } else {
            // Preserve any stores outside the manager's scope while updating the manager's stores.
            $otherStoreIds = $user->stores()
                ->whereNotIn('stores.id', $allowedStoreIds)
                ->pluck('stores.id')
                ->all();
            $user->stores()->sync(array_values(array_unique(array_merge($otherStoreIds, $requestedStoreIds))));
        }

        return redirect()->route('users.index')->with('success', "User {$user->name} updated successfully.");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        $this->authorizeManageUser($actor, $user);

        if ($actor->id === $user->id) {
            return back()->with('error', 'You cannot delete your own account.');
        }

        if ($user->sales()->exists() || $user->stockMovements()->exists() || $user->purchases()->exists()) {
            $user->update(['is_active' => false]);

            return back()->with('success', 'User has transaction history and was deactivated instead of deleted.');
        }

        if ($user->profile_picture) {
            Storage::disk('public')->delete($user->profile_picture);
        }

        $user->delete();

        return redirect()->route('users.index')->with('success', 'User deleted successfully.');
    }

    public function editProfile(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'profileUser' => $request->user(),
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'phone' => ['nullable', 'string', 'max:50'],
            'password' => ['nullable', 'string', 'min:6'],
            'profile_picture' => ['nullable', 'image', 'max:2048'],
        ]);

        $updateData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
        ];

        if (filled($validated['password'] ?? null)) {
            $updateData['password'] = $validated['password'];
        }

        if ($request->hasFile('profile_picture')) {
            if ($user->profile_picture) {
                Storage::disk('public')->delete($user->profile_picture);
            }
            $updateData['profile_picture'] = $request->file('profile_picture')->store('profile-pictures', 'public');
        }

        $user->update($updateData);

        return back()->with('success', 'Profile updated successfully.');
    }

    /**
     * @return array<string, string>
     */
    private function assignableRoles(User $actor): array
    {
        if ($actor->isAdmin()) {
            return User::ROLE_LABELS;
        }

        return [
            User::ROLE_CASHIER => User::ROLE_LABELS[User::ROLE_CASHIER],
            User::ROLE_INVENTORY_STAFF => User::ROLE_LABELS[User::ROLE_INVENTORY_STAFF],
        ];
    }

    private function authorizeManageUser(User $actor, User $target): void
    {
        if ($actor->isAdmin()) {
            return;
        }

        abort_unless($actor->isManager(), 403);
        abort_unless(in_array($target->role, [User::ROLE_CASHIER, User::ROLE_INVENTORY_STAFF], true), 403);

        $actorStoreIds = $actor->accessibleStoreIds();
        $targetStoreIds = $target->stores()->pluck('stores.id')->map(fn ($id) => (int) $id)->all();

        abort_unless(array_intersect($actorStoreIds, $targetStoreIds) !== [], 403);
    }
}
