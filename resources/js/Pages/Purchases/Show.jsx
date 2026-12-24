import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { ConfirmModal, FormErrors, PageHeader, StatusBadge } from '../../Components/UI';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../lib/format';

export default function PurchaseShow({ purchase }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const canReceive = purchase.status === 'ordered' || purchase.status === 'partial';
  const [confirmCancel, setConfirmCancel] = useState(false);

  const receiveForm = useForm({
    items: (purchase.items ?? []).map((item) => ({
      id: item.id,
      quantity_to_receive: Math.max(0, item.quantity_ordered - item.quantity_received),
    })),
  });

  const updateReceiveQty = (itemId, qty) => {
    receiveForm.setData(
      'items',
      receiveForm.data.items.map((row) =>
        row.id === itemId ? { ...row, quantity_to_receive: Math.max(0, Number(qty || 0)) } : row,
      ),
    );
  };

  const submitReceive = (event) => {
    event.preventDefault();
    receiveForm.post(`/purchases/${purchase.id}/receive`, { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout>
      <Head title={`PO ${purchase.purchase_number}`} />

      <main>
        <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
          <PageHeader
            title={purchase.purchase_number}
            subtitle={`${purchase.supplier?.name} → ${purchase.store?.name} (${purchase.store?.code})`}
            breadcrumb={[
              { label: 'Purchase Orders', href: '/purchases' },
              { label: purchase.purchase_number },
            ]}
            actions={
              <>
                {purchase.status === 'ordered' && (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="inline-flex h-10.5 items-center rounded-xl border border-error-300 bg-error-50 px-4 text-xs font-semibold text-error-700 hover:bg-error-100 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300"
                  >
                    Cancel PO
                  </button>
                )}
                <Link href="/purchases" className={BTN_SECONDARY}>
                  Back to Purchases
                </Link>
              </>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-5 sm:grid-cols-4 dark:border-gray-800">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Status</p>
                <div className="mt-1.5">
                  <StatusBadge status={purchase.status} />
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Order Date</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                  {formatDate(purchase.purchase_date)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Created By</p>
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">{purchase.user?.name}</p>
                {purchase.received_at && (
                  <p className="text-[11px] text-gray-400">
                    Received {formatDateTime(purchase.received_at)}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Total Cost</p>
                <p className="mt-1 text-base font-bold tabular-nums text-brand-600 dark:text-brand-400">
                  {formatCurrency(purchase.total_cost, currency)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <FormErrors errors={receiveForm.errors} />
            </div>

            <form onSubmit={submitReceive}>
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Product</th>
                        <th className={TH_CLASS}>Receiving Progress</th>
                        <th className={`${TH_CLASS} text-right`}>Unit Cost</th>
                        <th className={`${TH_CLASS} text-right`}>Line Total</th>
                        {canReceive && <th className={`${TH_CLASS} text-right`}>Receive Now</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {purchase.items?.map((item) => {
                        const remaining = item.quantity_ordered - item.quantity_received;
                        const pct = Math.round((item.quantity_received / Math.max(1, item.quantity_ordered)) * 100);
                        const currentInput =
                          receiveForm.data.items.find((r) => r.id === item.id)?.quantity_to_receive ?? 0;

                        return (
                          <tr key={item.id}>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-gray-900 dark:text-white">{item.product?.name}</p>
                              <p className="font-mono text-xs text-gray-400">{item.product?.sku}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="min-w-[130px]">
                                <div className="mb-1 flex justify-between text-xs">
                                  <span className="font-semibold text-gray-700 dark:text-gray-300">
                                    {item.quantity_received} / {item.quantity_ordered}
                                  </span>
                                  <span className="text-gray-400">{pct}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                  <div
                                    className={`h-full rounded-full ${
                                      pct >= 100 ? 'bg-success-500' : 'bg-brand-500'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                              {formatCurrency(item.unit_cost, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold text-gray-900 dark:text-white">
                              {formatCurrency(item.line_total, currency)}
                            </td>
                            {canReceive && (
                              <td className="px-4 py-3.5 text-right">
                                {remaining > 0 ? (
                                  <input
                                    type="number"
                                    min="0"
                                    max={remaining}
                                    value={currentInput}
                                    onChange={(e) => updateReceiveQty(item.id, e.target.value)}
                                    className={`${INPUT_CLASS} ml-auto h-9 w-24 text-right font-bold`}
                                  />
                                ) : (
                                  <span className="rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-400">
                                    Complete
                                  </span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-5 dark:border-gray-800">
                <div>
                  {purchase.notes && <p className="text-xs text-gray-500">Notes: {purchase.notes}</p>}
                  <p className="text-base font-bold tabular-nums text-gray-900 dark:text-white">
                    Total PO Value: {formatCurrency(purchase.total_cost, currency)}
                  </p>
                </div>

                {canReceive && (
                  <button type="submit" disabled={receiveForm.processing} className={BTN_PRIMARY}>
                    {receiveForm.processing ? 'Receiving Stock...' : 'Receive Stock Into Store'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={confirmCancel}
        title="Cancel Purchase Order"
        message={`Cancel purchase order ${purchase.purchase_number}? This action cannot be undone.`}
        confirmLabel="Cancel PO"
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false);
          router.post(`/purchases/${purchase.id}/cancel`);
        }}
      />
    </AuthenticatedLayout>
  );
}
