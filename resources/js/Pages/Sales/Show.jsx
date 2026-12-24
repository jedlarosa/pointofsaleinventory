import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import { IconPrinter } from '../../Components/Icons';
import { CARD_CLASS, formatCurrency, formatDateTime, statusBadgeClass } from '../../lib/format';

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
          <Breadcrumb pageName={sale.transaction_number} />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-5 dark:border-gray-800">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-mono text-xl font-bold text-gray-900 dark:text-white">
                    {sale.transaction_number}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                      sale.status,
                    )}`}
                  >
                    {sale.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {sale.store?.name} ({sale.store?.code}) · {formatDateTime(sale.sold_at)}
                </p>
                <p className="text-xs text-gray-500">
                  Cashier: <strong>{sale.user?.name}</strong> · Customer:{' '}
                  <strong>{sale.customer_name || 'Walk-in Customer'}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/sales/${sale.id}/receipt`}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                >
                  <IconPrinter />
                  Printable Receipt
                </Link>
                <Link
                  href="/sales"
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                >
                  Back
                </Link>
              </div>
            </div>

            {sale.status !== 'completed' && (
              <div className="mt-4 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
                <p className="font-semibold capitalize">
                  Transaction {sale.status} by {sale.voided_by_user?.name ?? 'Authorized User'} on{' '}
                  {formatDateTime(sale.voided_at)}
                </p>
                <p className="mt-1 text-xs">Reason: {sale.void_reason}</p>
              </div>
            )}

            {/* Line Items */}
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                    <th className="py-2.5 pr-4">Item</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Unit Price</th>
                    <th className="pl-3 py-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                  {sale.items?.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-gray-900 dark:text-white">{item.product_name}</p>
                        <p className="font-mono text-xs text-gray-400">{item.sku}</p>
                      </td>
                      <td className="px-3 py-3 text-right text-gray-700 dark:text-gray-300">{item.quantity}</td>
                      <td className="px-3 py-3 text-right text-gray-700 dark:text-gray-300">
                        {formatCurrency(item.unit_price, currency)}
                      </td>
                      <td className="pl-3 py-3 text-right font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(item.line_total, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Payments */}
            <div className="mt-6 grid grid-cols-1 gap-6 border-t border-gray-200 pt-5 md:grid-cols-2 dark:border-gray-800">
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Payments Received
                </h4>
                <div className="space-y-2">
                  {sale.payments?.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900/50"
                    >
                      <div>
                        <p className="font-medium text-gray-800 dark:text-white">{p.payment_method?.name}</p>
                        {p.reference_number && (
                          <p className="font-mono text-xs text-gray-500">Ref: {p.reference_number}</p>
                        )}
                      </div>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(p.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600 dark:text-gray-300">
                  <span>Subtotal</span>
                  <span>{formatCurrency(sale.subtotal, currency)}</span>
                </div>
                {Number(sale.discount_amount) > 0 && (
                  <div className="flex justify-between text-error-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(sale.discount_amount, currency)}</span>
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
                <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-900 dark:border-gray-700 dark:text-white">
                  <span>Total Amount</span>
                  <span>{formatCurrency(sale.total_amount, currency)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Amount Tendered</span>
                  <span>{formatCurrency(sale.paid_amount, currency)}</span>
                </div>
                <div className="flex justify-between text-xs text-success-600">
                  <span>Change</span>
                  <span>{formatCurrency(sale.change_amount, currency)}</span>
                </div>
              </div>
            </div>

            {/* Void / Refund Authorized Controls */}
            {canVoidOrRefund && sale.status === 'completed' && (
              <div className="mt-6 border-t border-gray-200 pt-5 dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActionMode('void')}
                    className="rounded-lg border border-error-500 px-4 py-2 text-sm font-medium text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10"
                  >
                    Void Transaction
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionMode('refund')}
                    className="rounded-lg border border-warning-500 px-4 py-2 text-sm font-medium text-warning-700 hover:bg-warning-50 dark:text-warning-400 dark:hover:bg-warning-500/10"
                  >
                    Refund Transaction
                  </button>
                </div>

                {actionMode && (
                  <form
                    onSubmit={submitAction}
                    className="mt-4 space-y-3 rounded-xl border border-error-200 bg-error-50/60 p-4 dark:border-error-500/30 dark:bg-error-500/10"
                  >
                    <p className="text-sm font-semibold text-error-700 dark:text-error-400">
                      Confirm {actionMode === 'void' ? 'Void' : 'Refund'} — Stock will be automatically restored to{' '}
                      {sale.store?.name}.
                    </p>
                    <input
                      type="text"
                      required
                      value={actionForm.data.reason}
                      onChange={(e) => actionForm.setData('reason', e.target.value)}
                      placeholder="Enter reason for void/refund (required)..."
                      className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={actionForm.processing}
                        className="rounded-lg bg-error-600 px-4 py-2 text-xs font-semibold text-white hover:bg-error-700"
                      >
                        Confirm {actionMode === 'void' ? 'Void' : 'Refund'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActionMode(null)}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
                      >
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
