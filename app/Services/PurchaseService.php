<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PurchaseService
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    /**
     * @param  array{
     *     purchase_date: string,
     *     notes?: ?string,
     *     receive_now?: bool,
     *     items: list<array{product_id: int, quantity_ordered: int, unit_cost: float|int}>
     * }  $payload
     */
    public function createPurchase(Store $store, Supplier $supplier, User $user, array $payload): Purchase
    {
        $itemsPayload = $payload['items'] ?? [];
        if ($itemsPayload === []) {
            throw ValidationException::withMessages([
                'items' => 'Add at least one product to the purchase order.',
            ]);
        }

        return DB::transaction(function () use ($store, $supplier, $user, $payload, $itemsPayload): Purchase {
            $receiveNow = (bool) ($payload['receive_now'] ?? false);
            $totalCost = 0.0;

            $purchase = Purchase::create([
                'purchase_number' => $this->generatePurchaseNumber(),
                'store_id' => $store->id,
                'supplier_id' => $supplier->id,
                'user_id' => $user->id,
                'received_by' => $receiveNow ? $user->id : null,
                'status' => $receiveNow ? Purchase::STATUS_RECEIVED : Purchase::STATUS_ORDERED,
                'purchase_date' => $payload['purchase_date'],
                'received_at' => $receiveNow ? now() : null,
                'total_cost' => 0,
                'notes' => $payload['notes'] ?? null,
            ]);

            foreach ($itemsPayload as $row) {
                $product = Product::query()->findOrFail($row['product_id']);
                $qty = (int) $row['quantity_ordered'];
                $unitCost = round((float) $row['unit_cost'], 2);

                if ($qty <= 0 || $unitCost < 0) {
                    throw ValidationException::withMessages([
                        'items' => "Invalid quantity or unit cost for {$product->name}.",
                    ]);
                }

                $lineTotal = round($qty * $unitCost, 2);
                $totalCost = round($totalCost + $lineTotal, 2);

                PurchaseItem::create([
                    'purchase_id' => $purchase->id,
                    'product_id' => $product->id,
                    'quantity_ordered' => $qty,
                    'quantity_received' => $receiveNow ? $qty : 0,
                    'unit_cost' => $unitCost,
                    'line_total' => $lineTotal,
                ]);

                if ($receiveNow) {
                    $this->inventoryService->adjustStock(
                        store: $store,
                        product: $product,
                        user: $user,
                        quantityChange: $qty,
                        type: StockMovement::TYPE_PURCHASE_RECEIVE,
                        reference: $purchase,
                        notes: "Received PO {$purchase->purchase_number} from {$supplier->name}",
                    );

                    if ($unitCost > 0) {
                        $product->update(['purchase_price' => $unitCost]);
                    }
                }
            }

            $purchase->update(['total_cost' => $totalCost]);

            return $purchase->load(['store', 'supplier', 'user', 'receivedByUser', 'items.product']);
        });
    }

    /**
     * @param  array<int, int>  $receiveMap  Map of purchase_item_id => quantity to receive now
     */
    public function receiveItems(Purchase $purchase, User $user, array $receiveMap): Purchase
    {
        if (in_array($purchase->status, [Purchase::STATUS_RECEIVED, Purchase::STATUS_CANCELLED], true)) {
            throw ValidationException::withMessages([
                'status' => 'This purchase order cannot receive additional stock.',
            ]);
        }

        return DB::transaction(function () use ($purchase, $user, $receiveMap): Purchase {
            $purchase->load(['store', 'supplier', 'items.product']);

            $receivedAny = false;

            foreach ($purchase->items as $item) {
                $toReceive = (int) ($receiveMap[$item->id] ?? 0);
                if ($toReceive <= 0) {
                    continue;
                }

                $remaining = $item->quantity_ordered - $item->quantity_received;
                if ($toReceive > $remaining) {
                    throw ValidationException::withMessages([
                        'items' => "Cannot receive more than remaining quantity ({$remaining}) for {$item->product->name}.",
                    ]);
                }

                $item->quantity_received += $toReceive;
                $item->save();
                $receivedAny = true;

                $this->inventoryService->adjustStock(
                    store: $purchase->store,
                    product: $item->product,
                    user: $user,
                    quantityChange: $toReceive,
                    type: StockMovement::TYPE_PURCHASE_RECEIVE,
                    reference: $purchase,
                    notes: "Received PO {$purchase->purchase_number} from {$purchase->supplier->name}",
                );

                if ((float) $item->unit_cost > 0) {
                    $item->product->update(['purchase_price' => $item->unit_cost]);
                }
            }

            if (! $receivedAny) {
                throw ValidationException::withMessages([
                    'items' => 'Enter at least one quantity to receive.',
                ]);
            }

            $purchase->refresh();
            $allReceived = $purchase->items->every(
                fn (PurchaseItem $item) => $item->quantity_received >= $item->quantity_ordered
            );

            $purchase->update([
                'status' => $allReceived ? Purchase::STATUS_RECEIVED : Purchase::STATUS_PARTIAL,
                'received_by' => $user->id,
                'received_at' => now(),
            ]);

            return $purchase->load(['store', 'supplier', 'user', 'receivedByUser', 'items.product']);
        });
    }

    private function generatePurchaseNumber(): string
    {
        $prefix = 'PO-'.now()->format('Ymd').'-';

        do {
            $candidate = $prefix.strtoupper(Str::random(4));
        } while (Purchase::query()->where('purchase_number', $candidate)->exists());

        return $candidate;
    }
}
