<?php

namespace App\Http\Controllers;

use App\Models\PaymentMethod;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Settings/Index', [
            'settingsData' => Setting::allWithDefaults(),
            'paymentMethods' => PaymentMethod::query()
                ->withCount('salePayments')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:150'],
            'business_address' => ['required', 'string', 'max:500'],
            'business_phone' => ['nullable', 'string', 'max:60'],
            'business_tin' => ['nullable', 'string', 'max:60'],
            'currency_code' => ['required', 'string', 'max:10'],
            'currency_symbol' => ['required', 'string', 'max:10'],
            'timezone' => ['required', 'string', 'max:60'],
            'date_format' => ['required', 'string', 'max:30'],
            'vat_enabled' => ['boolean'],
            'vat_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'vat_inclusive' => ['boolean'],
            'allow_negative_stock' => ['boolean'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:500'],
        ]);

        Setting::setMany([
            'business_name' => $validated['business_name'],
            'business_address' => $validated['business_address'],
            'business_phone' => $validated['business_phone'] ?? '',
            'business_tin' => $validated['business_tin'] ?? '',
            'currency_code' => strtoupper(trim($validated['currency_code'])),
            'currency_symbol' => trim($validated['currency_symbol']),
            'timezone' => $validated['timezone'],
            'date_format' => $validated['date_format'],
            'vat_enabled' => (bool) ($validated['vat_enabled'] ?? false),
            'vat_rate' => (float) $validated['vat_rate'],
            'vat_inclusive' => (bool) ($validated['vat_inclusive'] ?? false),
            'allow_negative_stock' => (bool) ($validated['allow_negative_stock'] ?? false),
            'receipt_header' => $validated['receipt_header'] ?? '',
            'receipt_footer' => $validated['receipt_footer'] ?? '',
        ]);

        return back()->with('success', 'Business and Philippine localization settings updated.');
    }

    public function storePaymentMethod(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:payment_methods,name'],
            'requires_reference' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $code = Str::slug($validated['name'], '_');
        if (PaymentMethod::query()->where('code', $code)->exists()) {
            $code .= '_'.Str::lower(Str::random(4));
        }

        PaymentMethod::create([
            'name' => trim($validated['name']),
            'code' => $code,
            'requires_reference' => (bool) ($validated['requires_reference'] ?? false),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'sort_order' => (int) ($validated['sort_order'] ?? 10),
        ]);

        return back()->with('success', 'Payment method added.');
    }

    public function updatePaymentMethod(Request $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:payment_methods,name,'.$paymentMethod->id],
            'requires_reference' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $paymentMethod->update([
            'name' => trim($validated['name']),
            'requires_reference' => (bool) ($validated['requires_reference'] ?? false),
            'is_active' => (bool) ($validated['is_active'] ?? false),
            'sort_order' => (int) ($validated['sort_order'] ?? $paymentMethod->sort_order),
        ]);

        return back()->with('success', 'Payment method updated.');
    }

    public function destroyPaymentMethod(PaymentMethod $paymentMethod): RedirectResponse
    {
        if ($paymentMethod->salePayments()->exists()) {
            return back()->with('error', 'Cannot delete a payment method that has been used in sales. Disable it instead.');
        }

        $paymentMethod->delete();

        return back()->with('success', 'Payment method deleted.');
    }
}
