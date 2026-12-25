<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public const ROLE_ADMIN = 'admin';

    public const ROLE_MANAGER = 'manager';

    public const ROLE_CASHIER = 'cashier';

    public const ROLE_INVENTORY_STAFF = 'inventory_staff';

    /**
     * @var list<string>
     */
    public const ROLES = [
        self::ROLE_ADMIN,
        self::ROLE_MANAGER,
        self::ROLE_CASHIER,
        self::ROLE_INVENTORY_STAFF,
    ];

    /**
     * @var array<string, string>
     */
    public const ROLE_LABELS = [
        self::ROLE_ADMIN => 'Admin',
        self::ROLE_MANAGER => 'Manager',
        self::ROLE_CASHIER => 'Cashier',
        self::ROLE_INVENTORY_STAFF => 'Inventory Staff',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'phone',
        'profile_picture',
        'password',
        'role',
        'is_active',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function stores(): BelongsToMany
    {
        return $this->belongsToMany(Store::class)->withTimestamps();
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    public function apiTokens(): HasMany
    {
        return $this->hasMany(ApiToken::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isManager(): bool
    {
        return $this->role === self::ROLE_MANAGER;
    }

    public function isCashier(): bool
    {
        return $this->role === self::ROLE_CASHIER;
    }

    public function isInventoryStaff(): bool
    {
        return $this->role === self::ROLE_INVENTORY_STAFF;
    }

    /**
     * @param  string|list<string>  $roles
     */
    public function hasRole(string|array $roles): bool
    {
        return in_array($this->role, (array) $roles, true);
    }

    public function canVoidSales(): bool
    {
        return $this->hasRole([self::ROLE_ADMIN, self::ROLE_MANAGER]);
    }

    public function canManageSettings(): bool
    {
        return $this->isAdmin();
    }

    /**
     * @return Builder<Store>
     */
    public function accessibleStoresQuery(): Builder
    {
        if ($this->isAdmin()) {
            return Store::query();
        }

        return Store::query()->whereHas('users', function (Builder $query): void {
            $query->where('users.id', $this->id);
        });
    }

    /**
     * @return list<int>
     */
    public function accessibleStoreIds(): array
    {
        if ($this->isAdmin()) {
            return Store::query()->pluck('id')->map(fn ($id) => (int) $id)->all();
        }

        return $this->stores()->pluck('stores.id')->map(fn ($id) => (int) $id)->all();
    }

    public function canAccessStore(int|Store $store): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        $storeId = $store instanceof Store ? $store->id : $store;

        return in_array($storeId, $this->accessibleStoreIds(), true);
    }
}
