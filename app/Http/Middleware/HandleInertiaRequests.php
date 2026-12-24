<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root Blade template that renders the React application.
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default with every page.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'role_label' => User::ROLE_LABELS[$user->role] ?? ucfirst((string) $user->role),
                    'profile_picture' => $user->profile_picture,
                    'is_admin' => $user->isAdmin(),
                    'can_void_sales' => $user->canVoidSales(),
                    'can_manage_settings' => $user->canManageSettings(),
                    'stores' => $user->accessibleStoresQuery()
                        ->where('is_active', true)
                        ->orderBy('name')
                        ->get(['id', 'name', 'code'])
                        ->map(fn ($store) => [
                            'id' => $store->id,
                            'name' => $store->name,
                            'code' => $store->code,
                        ])
                        ->values()
                        ->all(),
                ] : null,
            ],
            'settings' => fn () => Setting::allWithDefaults(),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ]);
    }
}
