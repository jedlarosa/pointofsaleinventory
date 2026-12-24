import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { PageHeader, PaymentBadge, StatusBadge } from '../../Components/UI';
import { IconAlertTriangle, IconPrinter } from '../../Components/Icons';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
  formatDateTime,
} from '../../lib/format';

export default function SaleShow({ sale, canVoidOrRefund }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const [actionMode, setActionMode] = useState(null);

  const actionForm = useForm({ reason: '' });

  const submitAction = (event) => {
    event.preventDefault();
    if (!actionMode) {
      return;
    }

    actionForm.post(`/sales/${sale.id}/${actionMode}`, {
      onSuccess: () => {
        setActionMode(null);
        actionForm.reset();
      },
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title={`Sale ${sale.transaction_number}`} />

      <main>
        <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
          <PageHeader
            title={sale.transaction_number}
            subtitle={`${sale.store?.name} (${sale.store?.code}) · ${formatDateTime(sale.sold_at)}`}
            breadcrumb={[
              { label: 'Sales History', href: '/sales' },
              { label: sale.transaction_number },
            ]}
            actions={
              <>
                <Link href="/sales" className={BTN_SECONDARY}>
                  Back to Sales
                </Link>
                <Link href={`/sales/${sale.id}/receipt`} className={BTN_PRIMARY}>
                  <IconPrinter className="h-4 w-4" />
                  Printable Receipt
                </Link>
              </>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            {/* Metadata Grid */}
            <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-5 sm:grid-cols-4 dark:border-gray-800">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Status</p>
                <div className="mt-1.5">
                  <StatusBadge status={sale.status} />
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Cashier</p>
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">{sale.user?.name}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Customer</p>
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                  {sale.customer_name || 'Walk-in Customer'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Total Paid</p>
                <p className="mt-1 text-base font-bold text-brand-600 tabular-nums dark:text-brand-400">
                  {formatCurrency(sale.total_amount, currency)}
                </p>
              </div>
            </div>

            {sale.status !== 'completed' && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-800 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300">
                <IconAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-error-600 dark:text-error-400" />
                <div>
                  <p className="font-semibold capitalize">
                    Transaction {sale.status} by {sale.voided_by_user?.name ?? 'Authorized User'} on{' '}
                    {formatDateTime(sale.voided_at)}
                  </p>
                  <p className="mt-0.5 text-xs">Reason: {sale.void_reason}</p>
                </div>
              </div>
            )}

            {/* Itemized Table */}
            <div className={`${TABLE_WRAP_CLASS} mt-6`}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>Item</th>
                      <th className={`${TH_CLASS} text-right`}>Qty</th>
                      <th className={`${TH_CLASS} text-right`}>Unit Price</th>
                      <th className={`${TH_CLASS} text-right`}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                    {sale.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-gray-900 dark:text-white">{item.product_name}</p>
                          <p className="font-mono text-xs text-gray-400">{item.sku}</p>
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-gray-700 dark:text-gray-300">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                          {formatCurrency(item.unit_price, currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-gray-900 dark:text-white">
                          {formatCurrency(item.line_total, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payments & Financial Summary */}
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-900/60">
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Payment Breakdown
                </h4>
                <div className="space-y-2.5">
                  {sale.payments?.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-sm">
                      <div>
                        <PaymentBadge name={p.payment_method?.name} code={p.payment_method?.code} />
                        {p.reference_number && (
                          <p className="mt-1 font-mono text-[11px] text-gray-500">Ref: {p.reference_number}</p>
                        )}
                      </div>
                      <span className="font-bold text-gray-900 tabular-nums dark:text-white">
                        {formatCurrency(p.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-gray-100 bg-gray-50/70 p-4 text-sm tabular-nums dark:border-gray-800 dark:bg-gray-900/60">
                <div className="flex justify-between text-gray-600 dark:text-gray-300">
                  <span>Subtotal</span>
                  <span>{formatCurrency(sale.subtotal, currency)}</span>
                </div>
                {Number(sale.discount_amount) > 0 && (
                  <div className="flex justify-between text-error-600">
                    <span>Discount</span>
                    <span>−{formatCurrency(sale.discount_amount, currency)}</span>
                  </div>
                )}
                {Number(sale.tax_rate) > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>
                      VAT ({sale.tax_rate}% {sale.tax_inclusive ? 'Inclusive' : 'Exclusive'})
                    </span>
                    <span>{formatCurrency(sale.tax_amount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-2.5 text-base font-bold text-gray-900 dark:border-gray-700 dark:text-white">
                  <span>Total Amount</span>
                  <span>{formatCurrency(sale.total_amount, currency)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Tendered</span>
                  <span>{formatCurrency(sale.paid_amount, currency)}</span>
                </div>
                <div className="flex justify-between text-xs font-semibold text-success-600 dark:text-success-400">
                  <span>Change</span>
                  <span>{formatCurrency(sale.change_amount, currency)}</span>
                </div>
              </div>
            </div>

            {/* Authorized Void / Refund Controls */}
            {canVoidOrRefund && sale.status === 'completed' && (
              <div className="mt-6 border-t border-gray-100 pt-5 dark:border-gray-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">Manager / Admin Controls</p>
                    <p className="text-xs text-gray-500">
                      Voiding or refunding automatically restores deducted stock to {sale.store?.name}.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActionMode('void')}
                      className="rounded-xl border border-error-300 bg-error-50 px-4 py-2 text-xs font-semibold text-error-700 hover:bg-error-100 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300"
                    >
                      Void Transaction
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionMode('refund')}
                      className="rounded-xl border border-warning-300 bg-warning-50 px-4 py-2 text-xs font-semibold text-warning-800 hover:bg-warning-100 dark:border-warning-500/30 dark:bg-warning-500/15 dark:text-warning-300"
                    >
                      Issue Refund
                    </button>
                  </div>
                </div>

                {actionMode && (
                  <form
                    onSubmit={submitAction}
                    className="mt-4 space-y-3 rounded-2xl border border-error-200 bg-error-50/70 p-4 dark:border-error-500/30 dark:bg-error-500/10"
                  >
                    <p className="text-sm font-semibold text-error-800 dark:text-error-300">
                      Confirm {actionMode === 'void' ? 'Transaction Void' : 'Customer Refund'}
                    </p>
                    <input
                      type="text"
                      required
                      value={actionForm.data.reason}
                      onChange={(e) => actionForm.setData('reason', e.target.value)}
                      placeholder="Provide an audit reason (required)..."
                      className={INPUT_CLASS}
                    />
                    <div className="flex items-center gap-2">
                      <button type="submit" disabled={actionForm.processing} className={BTN_DANGER}>
                        Confirm {actionMode === 'void' ? 'Void' : 'Refund'}
                      </button>
                      <button type="button" onClick={() => setActionMode(null)} className={BTN_SECONDARY}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
