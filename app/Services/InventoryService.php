<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\StockTransfer;
use App\Models\StockTransferItem;
use App\Models\Store;
use App\Models\StoreInventory;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    public function adjustStock(
        Store $store,
        Product $product,
        User $user,
        int $quantityChange,
        string $type,
        ?Model $reference = null,
        ?string $notes = null,
        ?int $reorderLevel = null,
    ): StockMovement {
        if ($quantityChange === 0) {
            throw ValidationException::withMessages([
                'quantity' => 'Quantity change must not be zero.',
            ]);
        }

        return DB::transaction(function () use (
            $store,
            $product,
            $user,
            $quantityChange,
            $type,
            $reference,
            $notes,
            $reorderLevel
        ): StockMovement {
            $inventory = StoreInventory::query()
                ->where('store_id', $store->id)
                ->where('product_id', $product->id)
                ->lockForUpdate()
                ->first();

            if (! $inventory) {
                $inventory = StoreInventory::create([
                    'store_id' => $store->id,
                    'product_id' => $product->id,
                    'quantity' => 0,
                    'reorder_level' => $reorderLevel ?? $product->low_stock_threshold,
                ]);
                $inventory = StoreInventory::query()
                    ->whereKey($inventory->id)
                    ->lockForUpdate()
                    ->firstOrFail();
            }

            $before = (int) $inventory->quantity;
            $after = $before + $quantityChange;
            $allowNegative = (bool) Setting::getValue('allow_negative_stock', false);

            if (! $allowNegative && $after < 0) {
                throw ValidationException::withMessages([
                    'stock' => "Insufficient stock for {$product->name} ({$product->sku}) at {$store->name}. Available: {$before}, requested: ".abs($quantityChange).'.',
                ]);
            }

            $inventory->quantity = $after;
            if ($reorderLevel !== null) {
                $inventory->reorder_level = $reorderLevel;
            }
            $inventory->save();

            return StockMovement::create([
                'store_id' => $store->id,
                'product_id' => $product->id,
                'user_id' => $user->id,
                'type' => $type,
                'quantity_change' => $quantityChange,
                'quantity_before' => $before,
                'quantity_after' => $after,
                'reference_type' => $reference ? $reference::class : null,
                'reference_id' => $reference?->getKey(),
                'notes' => $notes,
            ]);
        });
    }

    /**
     * @param  list<array{product_id: int, quantity: int}>  $items
     */
    public function transferStock(
        Store $fromStore,
        Store $toStore,
        array $items,
        User $user,
        ?string $notes = null,
    ): StockTransfer {
        if ($fromStore->id === $toStore->id) {
            throw ValidationException::withMessages([
                'to_store_id' => 'Destination store must be different from the source store.',
            ]);
        }

        if ($items === []) {
            throw ValidationException::withMessages([
                'items' => 'Select at least one product to transfer.',
            ]);
        }

        return DB::transaction(function () use ($fromStore, $toStore, $items, $user, $notes): StockTransfer {
            $transfer = StockTransfer::create([
                'transfer_number' => $this->generateTransferNumber(),
                'from_store_id' => $fromStore->id,
                'to_store_id' => $toStore->id,
                'user_id' => $user->id,
                'status' => 'completed',
                'notes' => $notes,
                'transferred_at' => now(),
            ]);

            foreach ($items as $row) {
                $quantity = (int) $row['quantity'];
                if ($quantity <= 0) {
                    throw ValidationException::withMessages([
                        'items' => 'Transfer quantities must be greater than zero.',
                    ]);
                }

                $product = Product::query()->findOrFail($row['product_id']);

                StockTransferItem::create([
                    'stock_transfer_id' => $transfer->id,
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                ]);

                $this->adjustStock(
                    store: $fromStore,
                    product: $product,
                    user: $user,
                    quantityChange: -$quantity,
                    type: StockMovement::TYPE_TRANSFER_OUT,
                    reference: $transfer,
                    notes: "Transfer {$transfer->transfer_number} to {$toStore->name}",
                );

                $this->adjustStock(
                    store: $toStore,
                    product: $product,
                    user: $user,
                    quantityChange: $quantity,
                    type: StockMovement::TYPE_TRANSFER_IN,
                    reference: $transfer,
                    notes: "Transfer {$transfer->transfer_number} from {$fromStore->name}",
                );
            }

            return $transfer->load(['fromStore', 'toStore', 'user', 'items.product']);
        });
    }

    private function generateTransferNumber(): string
    {
        $prefix = 'TRF-'.now()->format('Ymd').'-';

        do {
            $candidate = $prefix.strtoupper(Str::random(4));
        } while (StockTransfer::query()->where('transfer_number', $candidate)->exists());

        return $candidate;
    }
}
