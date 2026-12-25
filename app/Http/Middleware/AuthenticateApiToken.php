<?php

namespace App\Http\Middleware;

use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $bearer = $request->bearerToken();

        if (! $bearer) {
            return response()->json([
                'message' => 'Unauthenticated. Missing Bearer token.',
            ], 401);
        }

        $token = ApiToken::findValidToken($bearer);

        if (! $token) {
            return response()->json([
                'message' => 'Unauthenticated. Token is invalid, expired, or account is inactive.',
            ], 401);
        }

        $token->forceFill(['last_used_at' => now()])->saveQuietly();

        Auth::setUser($token->user);
        $request->setUserResolver(static fn () => $token->user);
        $request->attributes->set('api_token', $token);

        return $next($request);
    }
}
