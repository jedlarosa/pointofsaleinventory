<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class ApiToken extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'token',
        'last_used_at',
        'expires_at',
    ];

    protected $hidden = [
        'token',
    ];

    protected function casts(): array
    {
        return [
            'last_used_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Issue a new personal access token and return the raw bearer string + model.
     *
     * @return array{plainTextToken: string, accessToken: self}
     */
    public static function issue(User $user, string $name = 'mobile-app', ?int $ttlDays = 30): array
    {
        $plain = Str::random(48);

        $record = self::create([
            'user_id' => $user->id,
            'name' => Str::limit(trim($name) ?: 'mobile-app', 120, ''),
            'token' => hash('sha256', $plain),
            'expires_at' => $ttlDays ? now()->addDays($ttlDays) : null,
        ]);

        return [
            'plainTextToken' => "{$record->id}|{$plain}",
            'accessToken' => $record,
        ];
    }

    public static function findValidToken(string $bearer): ?self
    {
        $parts = explode('|', trim($bearer), 2);
        if (count($parts) !== 2 || ! ctype_digit($parts[0]) || $parts[1] === '') {
            return null;
        }

        [$id, $plain] = $parts;
        $record = self::query()->with('user')->find((int) $id);

        if (! $record) {
            return null;
        }

        if ($record->expires_at && $record->expires_at->isPast()) {
            return null;
        }

        if (! hash_equals($record->token, hash('sha256', $plain))) {
            return null;
        }

        if (! $record->user || ! $record->user->is_active) {
            return null;
        }

        return $record;
    }
}
