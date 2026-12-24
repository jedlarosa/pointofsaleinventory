<?php

namespace App\Services;

use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SaleService
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    /**
     * @param  array{
     *     customer_name?: ?string,
     *     discount_type?: string,
     *     discount_value?: float|int,
     *     notes?: ?string,
     *     items: list<array{product_id: int, quantity: int, discount_amount?: float|int}>,
     *     payments: list<array{payment_method_id: int, amount: float|int, reference_number?: ?string}>,
     *     sold_at?: mixed
     * }  $payload
     */
    public function createSale(Store $store, User $user, array $payload): Sale
    {
        $itemsPayload = $payload['items'] ?? [];
        $paymentsPayload = $payload['payments'] ?? [];

        if ($itemsPayload === []) {
            throw ValidationException::withMessages([
                'items' => 'Cart must contain at least one item.',
            ]);
        }

        if ($paymentsPayload === []) {
            throw ValidationException::withMessages([
                'payments' => 'At least one payment method is required.',
            ]);
        }

        return DB::transaction(function () use ($store, $user, $payload, $itemsPayload, $paymentsPayload): Sale {
            $settings = Setting::allWithDefaults();
            $vatEnabled = (bool) ($settings['vat_enabled'] ?? true);
            $vatRate = $vatEnabled ? (float) ($settings['vat_rate'] ?? 12.0) : 0.0;
            $vatInclusive = (bool) ($settings['vat_inclusive'] ?? true);

            $preparedItems = [];
            $subtotal = 0.0;

            foreach ($itemsPayload as $row) {
                $product = Product::query()->findOrFail($row['product_id']);
                $quantity = (int) $row['quantity'];

                if ($quantity <= 0) {
                    throw ValidationException::withMessages([
                        'items' => "Invalid quantity for {$product->name}.",
                    ]);
                }

                $unitPrice = (float) $product->selling_price;
                $costPrice = (float) $product->purchase_price;
                $itemDiscount = max(0.0, round((float) ($row['discount_amount'] ?? 0), 2));
                $grossLine = round($unitPrice * $quantity, 2);
                $itemDiscount = min($itemDiscount, $grossLine);
                $lineTotal = round($grossLine - $itemDiscount, 2);

                $subtotal = round($subtotal + $lineTotal, 2);

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'cost_price' => $costPrice,
                    'discount_amount' => $itemDiscount,
                    'line_total' => $lineTotal,
                ];
            }

            $discountType = ($payload['discount_type'] ?? 'fixed') === 'percent' ? 'percent' : 'fixed';
            $discountValue = max(0.0, round((float) ($payload['discount_value'] ?? 0), 2));

            if ($discountType === 'percent') {
                $discountValue = min($discountValue, 100.0);
                $discountAmount = round($subtotal * ($discountValue / 100.0), 2);
            } else {
                $discountAmount = min($discountValue, $subtotal);
            }

            $netAmount = max(0.0, round($subtotal - $discountAmount, 2));

            if ($vatEnabled && $vatRate > 0) {
                if ($vatInclusive) {
                    $totalAmount = $netAmount;
                    $taxAmount = round($netAmount - ($netAmount / (1 + ($vatRate / 100.0))), 2);
                } else {
                    $taxAmount = round($netAmount * ($vatRate / 100.0), 2);
                    $totalAmount = round($netAmount + $taxAmount, 2);
                }
            } else {
                $taxAmount = 0.0;
                $totalAmount = $netAmount;
            }

            $paidAmount = 0.0;
            $preparedPayments = [];

            foreach ($paymentsPayload as $paymentRow) {
                $method = PaymentMethod::query()->where('is_active', true)->findOrFail($paymentRow['payment_method_id']);
                $amount = round((float) $paymentRow['amount'], 2);

                if ($amount <= 0) {
                    continue;
                }

                $paidAmount = round($paidAmount + $amount, 2);
                $preparedPayments[] = [
                    'payment_method_id' => $method->id,
                    'amount' => $amount,
                    'reference_number' => $paymentRow['reference_number'] ?? null,
                ];
            }

            if ($preparedPayments === [] || $paidAmount + 0.001 < $totalAmount) {
                throw ValidationException::withMessages([
                    'payments' => 'Amount tendered must be greater than or equal to the total amount due.',
                ]);
            }

            $changeAmount = max(0.0, round($paidAmount - $totalAmount, 2));

            $sale = Sale::create([
                'transaction_number' => $this->generateTransactionNumber(),
                'store_id' => $store->id,
                'user_id' => $user->id,
                'customer_name' => filled($payload['customer_name'] ?? null) ? trim((string) $payload['customer_name']) : null,
                'subtotal' => $subtotal,
                'discount_type' => $discountType,
                'discount_value' => $discountValue,
                'discount_amount' => $discountAmount,
                'tax_rate' => $vatRate,
                'tax_inclusive' => $vatInclusive,
                'tax_amount' => $taxAmount,
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'change_amount' => $changeAmount,
                'status' => Sale::STATUS_COMPLETED,
                'notes' => $payload['notes'] ?? null,
                'sold_at' => $payload['sold_at'] ?? now(),
            ]);

            foreach ($preparedItems as $item) {
                /** @var Product $product */
                $product = $item['product'];

                SaleItem::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'sku' => $product->sku,
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'cost_price' => $item['cost_price'],
                    'discount_amount' => $item['discount_amount'],
                    'line_total' => $item['line_total'],
                ]);

                $this->inventoryService->adjustStock(
                    store: $store,
                    product: $product,
                    user: $user,
                    quantityChange: -$item['quantity'],
                    type: StockMovement::TYPE_SALE,
                    reference: $sale,
                    notes: "POS Sale {$sale->transaction_number}",
                );
            }

            foreach ($preparedPayments as $payment) {
                SalePayment::create([
                    'sale_id' => $sale->id,
                    'payment_method_id' => $payment['payment_method_id'],
                    'amount' => $payment['amount'],
                    'reference_number' => $payment['reference_number'],
                ]);
            }

            return $sale->load(['store', 'user', 'items.product', 'payments.paymentMethod']);
        });
    }

    public function voidOrRefundSale(Sale $sale, User $user, string $status, string $reason): Sale
    {
        if (! in_array($status, [Sale::STATUS_VOIDED, Sale::STATUS_REFUNDED], true)) {
            throw ValidationException::withMessages([
                'status' => 'Invalid sale status.',
            ]);
        }

        if ($sale->status !== Sale::STATUS_COMPLETED) {
            throw ValidationException::withMessages([
                'status' => 'Only completed transactions can be voided or refunded.',
            ]);
        }

        return DB::transaction(function () use ($sale, $user, $status, $reason): Sale {
            $sale->load(['store', 'items.product']);

            $sale->update([
                'status' => $status,
                'voided_by' => $user->id,
                'voided_at' => now(),
                'void_reason' => $reason,
            ]);

            $movementType = $status === Sale::STATUS_VOIDED
                ? StockMovement::TYPE_SALE_VOID
                : StockMovement::TYPE_SALE_REFUND;

            foreach ($sale->items as $item) {
                if (! $item->product) {
                    continue;
                }

                $this->inventoryService->adjustStock(
                    store: $sale->store,
                    product: $item->product,
                    user: $user,
                    quantityChange: $item->quantity,
                    type: $movementType,
                    reference: $sale,
                    notes: ucfirst($status)." sale {$sale->transaction_number}: {$reason}",
                );
            }

            return $sale->fresh(['store', 'user', 'voidedByUser', 'items', 'payments.paymentMethod']);
        });
    }

    private function generateTransactionNumber(): string
    {
        $prefix = 'INV-'.now()->format('Ymd').'-';

        do {
            $candidate = $prefix.strtoupper(Str::random(5));
        } while (Sale::query()->where('transaction_number', $candidate)->exists());

        return $candidate;
    }
}
