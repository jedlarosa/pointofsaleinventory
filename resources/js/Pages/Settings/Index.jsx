import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, statusBadgeClass } from '../../lib/format';

export default function SettingsIndex({ settingsData, paymentMethods }) {
  const { flash } = usePage().props;

  const settingsForm = useForm({
    business_name: settingsData.business_name ?? '',
    business_address: settingsData.business_address ?? '',
    business_phone: settingsData.business_phone ?? '',
    business_tin: settingsData.business_tin ?? '',
    currency_code: settingsData.currency_code ?? 'PHP',
    currency_symbol: settingsData.currency_symbol ?? '₱',
    timezone: settingsData.timezone ?? 'Asia/Manila',
    date_format: settingsData.date_format ?? 'YYYY-MM-DD',
    vat_enabled: Boolean(settingsData.vat_enabled),
    vat_rate: Number(settingsData.vat_rate ?? 12),
    vat_inclusive: Boolean(settingsData.vat_inclusive),
    allow_negative_stock: Boolean(settingsData.allow_negative_stock),
    receipt_header: settingsData.receipt_header ?? '',
    receipt_footer: settingsData.receipt_footer ?? '',
  });

  const pmForm = useForm({
    name: '',
    requires_reference: false,
    is_active: true,
    sort_order: paymentMethods.length + 1,
  });

  const saveSettings = (event) => {
    event.preventDefault();
    settingsForm.put('/settings', { preserveScroll: true });
  };

  const addPaymentMethod = (event) => {
    event.preventDefault();
    pmForm.post('/settings/payment-methods', {
      preserveScroll: true,
      onSuccess: () => pmForm.reset('name', 'requires_reference'),
    });
  };

  const toggleMethodField = (method, field) => {
    router.put(
      `/settings/payment-methods/${method.id}`,
      {
        name: method.name,
        requires_reference: field === 'requires_reference' ? !method.requires_reference : method.requires_reference,
        is_active: field === 'is_active' ? !method.is_active : method.is_active,
        sort_order: method.sort_order,
      },
      { preserveScroll: true },
    );
  };

  const deleteMethod = (method) => {
    if (confirm(`Delete payment method "${method.name}"?`)) {
      router.delete(`/settings/payment-methods/${method.id}`, { preserveScroll: true });
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title="System Settings" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <Breadcrumb pageName="Settings & Philippine Localization" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Business, Tax & Receipt Settings */}
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <h3 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">
                Business, VAT &amp; Receipt Configuration
              </h3>
              <p className="mb-6 text-sm text-gray-500">
                Configure Philippine currency, VAT rules, receipt text, and negative-stock safeguards.
              </p>

              {Object.keys(settingsForm.errors).length > 0 && (
                <div className="mb-4 rounded-xl border border-error-200 bg-error-50 p-3 text-xs text-error-700">
                  {Object.values(settingsForm.errors).map((err, i) => (
                    <p key={i}>{err}</p>
                  ))}
                </div>
              )}

              <form onSubmit={saveSettings} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Business Name *</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.data.business_name}
                      onChange={(e) => settingsForm.setData('business_name', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Head Office Address *</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.data.business_address}
                      onChange={(e) => settingsForm.setData('business_address', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Business Phone</label>
                    <input
                      type="text"
                      value={settingsForm.data.business_phone}
                      onChange={(e) => settingsForm.setData('business_phone', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>BIR TIN</label>
                    <input
                      type="text"
                      value={settingsForm.data.business_tin}
                      onChange={(e) => settingsForm.setData('business_tin', e.target.value)}
                      placeholder="123-456-789-000"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Currency Code *</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.data.currency_code}
                      onChange={(e) => settingsForm.setData('currency_code', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Currency Symbol *</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.data.currency_symbol}
                      onChange={(e) => settingsForm.setData('currency_symbol', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Timezone *</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.data.timezone}
                      onChange={(e) => settingsForm.setData('timezone', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Date Format *</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.data.date_format}
                      onChange={(e) => settingsForm.setData('date_format', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* VAT & Inventory Rules */}
                <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/50">
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-white">VAT &amp; Inventory Rules</h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={settingsForm.data.vat_enabled}
                        onChange={(e) => settingsForm.setData('vat_enabled', e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-brand-500"
                      />
                      Enable VAT calculation
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={settingsForm.data.vat_inclusive}
                        onChange={(e) => settingsForm.setData('vat_inclusive', e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-brand-500"
                      />
                      Prices are VAT-inclusive (PH standard)
                    </label>
                  </div>

                  <div className="max-w-xs">
                    <label className={LABEL_CLASS}>VAT Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={settingsForm.data.vat_rate}
                      onChange={(e) => settingsForm.setData('vat_rate', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={settingsForm.data.allow_negative_stock}
                      onChange={(e) => settingsForm.setData('allow_negative_stock', e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-brand-500"
                    />
                    Allow negative stock quantities (disabled by default for strict inventory control)
                  </label>
                </div>

                {/* Receipt Customization */}
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className={LABEL_CLASS}>Receipt Header</label>
                    <input
                      type="text"
                      value={settingsForm.data.receipt_header}
                      onChange={(e) => settingsForm.setData('receipt_header', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Receipt Footer</label>
                    <textarea
                      rows={2}
                      value={settingsForm.data.receipt_footer}
                      onChange={(e) => settingsForm.setData('receipt_footer', e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={settingsForm.processing}
                  className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {settingsForm.processing ? 'Saving...' : 'Save Settings'}
                </button>
              </form>
            </div>

            {/* Configurable Payment Methods */}
            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <h3 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">Payment Methods</h3>
              <p className="mb-5 text-sm text-gray-500">
                Manage Cash, GCash, Maya, and custom POS checkout payment options.
              </p>

              <form onSubmit={addPaymentMethod} className="mb-6 space-y-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-900/50">
                <div>
                  <label className={LABEL_CLASS}>Add Payment Method *</label>
                  <input
                    type="text"
                    required
                    value={pmForm.data.name}
                    onChange={(e) => pmForm.setData('name', e.target.value)}
                    placeholder="e.g., QRPh, ShopeePay, BDO Debit"
                    className={INPUT_CLASS}
                  />
                  {pmForm.errors.name && <p className="mt-1 text-xs text-error-600">{pmForm.errors.name}</p>}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={pmForm.data.requires_reference}
                    onChange={(e) => pmForm.setData('requires_reference', e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-500"
                  />
                  Show reference / approval # field at POS checkout
                </label>

                <div>
                  <button
                    type="submit"
                    disabled={pmForm.processing}
                    className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600"
                  >
                    + Add Payment Method
                  </button>
                </div>
              </form>

              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {paymentMethods.map((pm) => (
                  <div key={pm.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">{pm.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                            pm.is_active ? 'active' : 'inactive',
                          )}`}
                        >
                          {pm.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        {pm.requires_reference ? 'Captures Reference #' : 'No reference required'} ·{' '}
                        {pm.sale_payments_count} payment(s)
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleMethodField(pm, 'is_active')}
                        className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                      >
                        {pm.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMethodField(pm, 'requires_reference')}
                        className="rounded-lg border border-brand-500 px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                      >
                        {pm.requires_reference ? 'No Ref' : 'Require Ref'}
                      </button>
                      {pm.sale_payments_count === 0 && (
                        <button
                          type="button"
                          onClick={() => deleteMethod(pm)}
                          className="rounded-lg border border-error-500 px-2.5 py-1 text-xs font-medium text-error-600 hover:bg-error-50"
                        >
                          Del
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
