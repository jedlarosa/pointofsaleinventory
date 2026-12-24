<?php

namespace App\Http\Controllers;

use App\Models\PaymentMethod;
use App\Models\Sale;
use App\Models\Setting;
use App\Services\SaleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function __construct(private readonly SaleService $saleService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $accessibleStores = $user->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']);
        $accessibleIds = $accessibleStores->pluck('id')->all();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $search = trim((string) $request->string('search'));
        $status = trim((string) $request->string('status'));
        $paymentMethodId = $request->integer('payment_method_id') ?: null;
        $dateFrom = trim((string) $request->string('date_from'));
        $dateTo = trim((string) $request->string('date_to'));

        $sales = Sale::query()
            ->with(['store:id,name,code', 'user:id,name', 'payments.paymentMethod:id,name,code'])
            ->withCount('items')
            ->whereIn('store_id', $selectedStoreId ? [$selectedStoreId] : $accessibleIds)
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('transaction_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%");
                });
            })
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->when($paymentMethodId, function ($query) use ($paymentMethodId): void {
                $query->whereHas('payments', fn ($p) => $p->where('payment_method_id', $paymentMethodId));
            })
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('sold_at', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('sold_at', '<=', $dateTo))
            ->latest('sold_at')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Sales/Index', [
            'sales' => $sales,
            'stores' => $accessibleStores,
            'paymentMethods' => PaymentMethod::query()->orderBy('sort_order')->get(['id', 'name']),
            'filters' => [
                'store_id' => $selectedStoreId ? (string) $selectedStoreId : '',
                'search' => $search,
                'status' => $status,
                'payment_method_id' => $paymentMethodId ? (string) $paymentMethodId : '',
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }

    public function show(Request $request, Sale $sale): Response
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($sale->store_id), 403);

        $sale->load(['store', 'user:id,name,username', 'voidedByUser:id,name', 'items', 'payments.paymentMethod']);

        return Inertia::render('Sales/Show', [
            'sale' => $sale,
            'canVoidOrRefund' => $user->canVoidSales(),
        ]);
    }

    public function receipt(Request $request, Sale $sale): Response
    {
        $user = $request->user();
        abort_unless($user->canAccessStore($sale->store_id), 403);

        $sale->load(['store', 'user:id,name,username', 'items', 'payments.paymentMethod']);

        return Inertia::render('Sales/Receipt', [
            'sale' => $sale,
            'receiptSettings' => Setting::allWithDefaults(),
        ]);
    }

    public function void(Request $request, Sale $sale): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->canVoidSales() && $user->canAccessStore($sale->store_id), 403);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $this->saleService->voidOrRefundSale($sale, $user, Sale::STATUS_VOIDED, $validated['reason']);

        return back()->with('success', "Transaction {$sale->transaction_number} has been voided and inventory restored.");
    }

    public function refund(Request $request, Sale $sale): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->canVoidSales() && $user->canAccessStore($sale->store_id), 403);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $this->saleService->voidOrRefundSale($sale, $user, Sale::STATUS_REFUNDED, $validated['reason']);

        return back()->with('success', "Transaction {$sale->transaction_number} has been refunded and inventory restored.");
    }
}
