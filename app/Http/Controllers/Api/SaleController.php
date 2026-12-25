<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use App\Models\Setting;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SaleController extends Controller
{
    public function __construct(private readonly SaleService $saleService) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $accessibleIds = $user->accessibleStoreIds();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403, 'Unauthorized store access.');
        }

        $search = trim((string) $request->string('search'));
        $status = trim((string) $request->string('status'));
        $dateFrom = trim((string) $request->string('date_from'));
        $dateTo = trim((string) $request->string('date_to'));

        $sales = Sale::query()
            ->with(['store:id,name,code,address,phone', 'user:id,name', 'items', 'payments.paymentMethod:id,name,code'])
            ->withCount('items')
            ->whereIn('store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('transaction_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%");
                });
            })
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('sold_at', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('sold_at', '<=', $dateTo))
            ->latest('sold_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json($sales);
    }

    public function show(Request $request, Sale $sale): JsonResponse
    {
        abort_unless($request->user()->canAccessStore($sale->store_id), 403, 'Unauthorized store access.');

        $sale->load(['store', 'user:id,name,username', 'voidedByUser:id,name', 'items', 'payments.paymentMethod']);

        return response()->json([
            'sale' => $sale,
            'settings' => Setting::allWithDefaults(),
        ]);
    }

    public function void(Request $request, Sale $sale): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->canVoidSales() && $user->canAccessStore($sale->store_id), 403);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $updated = $this->saleService->voidOrRefundSale($sale, $user, Sale::STATUS_VOIDED, $validated['reason']);

        return response()->json([
            'message' => "Transaction {$updated->transaction_number} voided and inventory restored.",
            'sale' => $updated,
        ]);
    }

    public function refund(Request $request, Sale $sale): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->canVoidSales() && $user->canAccessStore($sale->store_id), 403);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $updated = $this->saleService->voidOrRefundSale($sale, $user, Sale::STATUS_REFUNDED, $validated['reason']);

        return response()->json([
            'message' => "Transaction {$updated->transaction_number} refunded and inventory restored.",
            'sale' => $updated,
        ]);
    }
}
