import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import {
  ConfirmModal,
  FormErrors,
  PageHeader,
  StatusBadge,
  ToggleSwitch,
} from '../../Components/UI';
import { IconPlus, IconTrash } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
} from '../../lib/format';

export default function SettingsIndex({ settingsData, paymentMethods }) {
  const { flash } = usePage().props;
  const [deleteTarget, setDeleteTarget] = useState(null);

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

  const s = settingsForm.data;

  return (
    <AuthenticatedLayout>
      <Head title="Settings & Philippine Localization" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <PageHeader
            title="Settings & Philippine Localization"
            subtitle="Configure business identity, BIR TIN, 12% VAT behavior, inventory safeguards, receipt layout, and POS payment methods."
            breadcrumb="Settings"
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Business, Tax & Inventory Configuration */}
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Business, Tax &amp; Receipt Configuration
              </h3>
              <p className="mb-6 mt-1 text-xs text-gray-500">
                Changes apply immediately to all POS registers and printed customer receipts.
              </p>

              <FormErrors errors={settingsForm.errors} />

              <form onSubmit={saveSettings} className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Business Name *</label>
                    <input
                      type="text"
                      required
                      value={s.business_name}
                      onChange={(e) => settingsForm.setData('business_name', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Head Office Address *</label>
                    <input
                      type="text"
                      required
                      value={s.business_address}
                      onChange={(e) => settingsForm.setData('business_address', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Business Phone</label>
                    <input
                      type="text"
                      value={s.business_phone}
                      onChange={(e) => settingsForm.setData('business_phone', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>BIR TIN</label>
                    <input
                      type="text"
                      value={s.business_tin}
                      onChange={(e) => settingsForm.setData('business_tin', e.target.value)}
                      placeholder="123-456-789-000"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Currency Code *</label>
                    <input
                      type="text"
                      required
                      value={s.currency_code}
                      onChange={(e) => settingsForm.setData('currency_code', e.target.value)}
                      className={`${INPUT_CLASS} font-mono uppercase`}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Currency Symbol *</label>
                    <input
                      type="text"
                      required
                      value={s.currency_symbol}
                      onChange={(e) => settingsForm.setData('currency_symbol', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Timezone *</label>
                    <input
                      type="text"
                      required
                      value={s.timezone}
                      onChange={(e) => settingsForm.setData('timezone', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Date Format *</label>
                    <input
                      type="text"
                      required
                      value={s.date_format}
                      onChange={(e) => settingsForm.setData('date_format', e.target.value)}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                </div>

                {/* VAT & Inventory Rules */}
                <div className="space-y-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">VAT &amp; Inventory Safeguards</h4>

                  <ToggleSwitch
                    checked={s.vat_enabled}
                    onChange={(val) => settingsForm.setData('vat_enabled', val)}
                    label="Enable Philippine VAT calculation"
                    description="Computes VATable sales and tax breakdown on checkout and receipts."
                  />

                  <ToggleSwitch
                    checked={s.vat_inclusive}
                    onChange={(val) => settingsForm.setData('vat_inclusive', val)}
                    label="Shelf prices are VAT-inclusive"
                    description="Standard Philippine retail mode: 12% VAT is extracted from shelf selling prices."
                  />

                  <div className="max-w-xs pt-1">
                    <label className={LABEL_CLASS}>VAT Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={s.vat_rate}
                      onChange={(e) => settingsForm.setData('vat_rate', e.target.value)}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </div>

                  <ToggleSwitch
                    checked={s.allow_negative_stock}
                    onChange={(val) => settingsForm.setData('allow_negative_stock', val)}
                    label="Allow negative stock quantities"
                    description="Keep disabled to strictly block overselling or stock-outs below zero."
                  />
                </div>

                {/* Receipt Copy */}
                <div className="space-y-4 border-t border-gray-100 pt-5 dark:border-gray-800">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">Receipt Messaging</h4>
                  <div>
                    <label className={LABEL_CLASS}>Receipt Header</label>
                    <input
                      type="text"
                      value={s.receipt_header}
                      onChange={(e) => settingsForm.setData('receipt_header', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Receipt Footer</label>
                    <textarea
                      rows={2}
                      value={s.receipt_footer}
                      onChange={(e) => settingsForm.setData('receipt_footer', e.target.value)}
                      className={TEXTAREA_CLASS}
                    />
                  </div>
                </div>

                <button type="submit" disabled={settingsForm.processing} className={BTN_PRIMARY}>
                  {settingsForm.processing ? 'Saving Settings...' : 'Save Configuration'}
                </button>
              </form>
            </div>

            {/* Right Column: Live Receipt Preview + Payment Methods */}
            <div className="space-y-6 xl:col-span-5">
              {/* Live Mini Receipt Preview */}
              <div className={CARD_CLASS}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">Live Receipt Preview</h3>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                    80mm Thermal
                  </span>
                </div>

                <div className="pos-surface rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
                  <div className="mx-auto max-w-[290px] rounded-xl border border-gray-200 bg-white p-4 font-mono text-[11px] text-gray-900 shadow-theme-sm">
                    <div className="border-b border-dashed border-gray-300 pb-2.5 text-center">
                      <p className="text-xs font-extrabold uppercase">{s.business_name || 'Business Name'}</p>
                      <p className="mt-0.5 text-[10px] text-gray-500">{s.business_address || 'Address'}</p>
                      {s.business_tin && <p className="text-[10px] text-gray-500">TIN: {s.business_tin}</p>}
                      {s.receipt_header && (
                        <p className="mt-1.5 font-bold uppercase tracking-wider text-gray-800">{s.receipt_header}</p>
                      )}
                    </div>
                    <div className="space-y-1 border-b border-dashed border-gray-300 py-2 text-[10px] tabular-nums">
                      <div className="flex justify-between">
                        <span>Kopiko Blanca × 2</span>
                        <span className="font-bold">{s.currency_symbol}190.00</span>
                      </div>
                      {s.vat_enabled && (
                        <div className="flex justify-between text-gray-500">
                          <span>VAT ({s.vat_rate}% {s.vat_inclusive ? 'Incl' : 'Excl'})</span>
                          <span>
                            {s.currency_symbol}
                            {s.vat_inclusive
                              ? (190 - 190 / (1 + Number(s.vat_rate || 0) / 100)).toFixed(2)
                              : (190 * (Number(s.vat_rate || 0) / 100)).toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between pt-1 text-xs font-extrabold">
                        <span>TOTAL</span>
                        <span>
                          {s.currency_symbol}
                          {s.vat_enabled && !s.vat_inclusive
                            ? (190 * (1 + Number(s.vat_rate || 0) / 100)).toFixed(2)
                            : '190.00'}
                        </span>
                      </div>
                    </div>
                    <p className="pt-2.5 text-center text-[10px] text-gray-500">
                      {s.receipt_footer || 'Thank you!'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Configurable Payment Methods */}
              <div className={CARD_CLASS}>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">POS Payment Methods</h3>
                <p className="mb-4 mt-1 text-xs text-gray-500">
                  Enable Cash, GCash, Maya, Card, or add custom local e-wallets.
                </p>

                <form
                  onSubmit={addPaymentMethod}
                  className="mb-5 space-y-3 rounded-2xl border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/50"
                >
                  <div>
                    <label className={LABEL_CLASS}>New Payment Method *</label>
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

                  <ToggleSwitch
                    checked={pmForm.data.requires_reference}
                    onChange={(val) => pmForm.setData('requires_reference', val)}
                    label="Capture reference / approval #"
                  />

                  <button type="submit" disabled={pmForm.processing} className={BTN_PRIMARY}>
                    <IconPlus className="h-4 w-4" />
                    Add Payment Method
                  </button>
                </form>

                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {paymentMethods.map((pm) => (
                    <div key={pm.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">{pm.name}</span>
                          <StatusBadge
                            status={pm.is_active ? 'active' : 'inactive'}
                            label={pm.is_active ? 'Active' : 'Disabled'}
                          />
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {pm.requires_reference ? 'Requires Ref #' : 'No Ref #'} · {pm.sale_payments_count} sale(s)
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleMethodField(pm, 'is_active')}
                          className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                        >
                          {pm.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMethodField(pm, 'requires_reference')}
                          className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
                        >
                          {pm.requires_reference ? 'Optional Ref' : 'Require Ref'}
                        </button>
                        {pm.sale_payments_count === 0 && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(pm)}
                            className="rounded-lg border border-error-200 p-1.5 text-error-600 hover:bg-error-50 dark:border-error-500/30"
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Payment Method"
        message={`Delete payment method "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          router.delete(`/settings/payment-methods/${target.id}`, { preserveScroll: true });
        }}
      />
    </AuthenticatedLayout>
  );
}
