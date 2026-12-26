<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Throwable;

class Setting extends Model
{
    public const CACHE_KEY = 'app_pos_settings';

    protected $fillable = [
        'key',
        'value',
    ];

    /**
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        return [
            'business_name' => 'CyberWrath Retail POS',
            'business_address' => '128 Ayala Avenue, Makati City, Metro Manila, Philippines',
            'business_phone' => '+63 2 8890 1234',
            'business_tin' => '123-456-789-000',
            'currency_code' => 'PHP',
            'currency_symbol' => '₱',
            'timezone' => 'Asia/Manila',
            'date_format' => 'YYYY-MM-DD',
            'vat_enabled' => true,
            'vat_rate' => 12.0,
            'vat_inclusive' => true,
            'allow_negative_stock' => false,
            'receipt_header' => 'OFFICIAL SALES RECEIPT · DEMO',
            'receipt_footer' => 'Maraming salamat po! Demo by cyberwrath.tech',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function allWithDefaults(): array
    {
        try {
            if (! Schema::hasTable('settings')) {
                return self::defaults();
            }

            $stored = Cache::remember(self::CACHE_KEY, 300, function (): array {
                return self::query()->pluck('value', 'key')->all();
            });
        } catch (Throwable) {
            return self::defaults();
        }

        $defaults = self::defaults();
        $result = [];

        foreach ($defaults as $key => $default) {
            if (! array_key_exists($key, $stored)) {
                $result[$key] = $default;

                continue;
            }

            $raw = $stored[$key];
            if (is_bool($default)) {
                $result[$key] = filter_var($raw, FILTER_VALIDATE_BOOL);
            } elseif (is_float($default)) {
                $result[$key] = (float) $raw;
            } elseif (is_int($default)) {
                $result[$key] = (int) $raw;
            } else {
                $result[$key] = $raw ?? '';
            }
        }

        return $result;
    }

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $all = self::allWithDefaults();

        return $all[$key] ?? $default;
    }

    /**
     * @param  array<string, mixed>  $values
     */
    public static function setMany(array $values): void
    {
        foreach ($values as $key => $value) {
            if (is_bool($value)) {
                $value = $value ? '1' : '0';
            }

            self::query()->updateOrCreate(
                ['key' => $key],
                ['value' => (string) $value]
            );
        }

        Cache::forget(self::CACHE_KEY);
    }
}
