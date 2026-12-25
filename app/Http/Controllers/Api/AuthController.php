<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiToken;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function health(): JsonResponse
    {
        $settings = Setting::allWithDefaults();

        return response()->json([
            'status' => 'ok',
            'app' => $settings['business_name'] ?? config('app.name'),
            'currency_code' => $settings['currency_code'] ?? 'PHP',
            'currency_symbol' => $settings['currency_symbol'] ?? '₱',
            'timezone' => $settings['timezone'] ?? 'Asia/Manila',
            'server_time' => now()->toIso8601String(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:120'],
        ]);

        $user = User::query()->where('username', trim($validated['username']))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'username' => ['The provided credentials do not match our records.'],
            ]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'username' => ['This account has been deactivated. Contact an administrator.'],
            ]);
        }

        $issued = ApiToken::issue($user, $validated['device_name'] ?? 'mobile-app');

        return response()->json([
            'token' => $issued['plainTextToken'],
            'token_type' => 'Bearer',
            'expires_at' => $issued['accessToken']->expires_at?->toIso8601String(),
            'user' => $this->formatUser($user),
            'settings' => Setting::allWithDefaults(),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->formatUser($request->user()),
            'settings' => Setting::allWithDefaults(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var ApiToken|null $token */
        $token = $request->attributes->get('api_token');
        $token?->delete();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role,
            'role_label' => User::ROLE_LABELS[$user->role] ?? ucfirst((string) $user->role),
            'is_admin' => $user->isAdmin(),
            'can_void_sales' => $user->canVoidSales(),
            'can_manage_settings' => $user->canManageSettings(),
            'stores' => $user->accessibleStoresQuery()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'code', 'address', 'phone'])
                ->map(fn ($store) => [
                    'id' => $store->id,
                    'name' => $store->name,
                    'code' => $store->code,
                    'address' => $store->address,
                    'phone' => $store->phone,
                ])
                ->values()
                ->all(),
        ];
    }
}
