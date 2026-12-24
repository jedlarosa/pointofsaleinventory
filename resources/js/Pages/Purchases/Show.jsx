import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import { CARD_CLASS, INPUT_CLASS, formatCurrency, formatDate, formatDateTime, statusBadgeClass } from '../../lib/format';

export default function PurchaseShow({ purchase }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const canReceive = purchase.status === 'ordered' || purchase.status === 'partial';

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

  const cancelOrder = () => {
    if (confirm(`Cancel purchase order ${purchase.purchase_number}?`)) {
      router.post(`/purchases/${purchase.id}/cancel`);
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title={`PO ${purchase.purchase_number}`} />

      <main>
        <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
          <Breadcrumb pageName={purchase.purchase_number} />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-5 dark:border-gray-800">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-mono text-xl font-bold text-gray-900 dark:text-white">
                    {purchase.purchase_number}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                      purchase.status,
                    )}`}
                  >
                    {purchase.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Supplier: <strong>{purchase.supplier?.name}</strong> · Branch:{' '}
                  <strong>
                    {purchase.store?.name} ({purchase.store?.code})
                  </strong>
                </p>
                <p className="mt-0.5 text-xs text-gray-500">
                  Purchase Date: {formatDate(purchase.purchase_date)} · Created by {purchase.user?.name}
                  {purchase.received_at && (
                    <> · Last received {formatDateTime(purchase.received_at)} by {purchase.received_by_user?.name}</>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {purchase.status === 'ordered' && (
                  <button
                    type="button"
                    onClick={cancelOrder}
                    className="rounded-lg border border-error-500 px-3.5 py-2 text-xs font-medium text-error-600 hover:bg-error-50"
                  >
                    Cancel PO
                  </button>
                )}
                <Link
                  href="/purchases"
                  className="rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
                >
                  Back to Purchases
                </Link>
              </div>
            </div>

            {Object.keys(receiveForm.errors).length > 0 && (
              <div className="mt-4 rounded-xl border border-error-200 bg-error-50 p-3 text-xs text-error-700">
                {Object.values(receiveForm.errors).map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

            <form onSubmit={submitReceive} className="mt-5">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">Product</th>
                      <th className="px-3 py-3 text-right">Ordered</th>
                      <th className="px-3 py-3 text-right">Received</th>
                      <th className="px-3 py-3 text-right">Unit Cost</th>
                      <th className="px-3 py-3 text-right">Line Total</th>
                      {canReceive && <th className="pl-3 py-3 text-right">Receive Now</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                    {purchase.items?.map((item) => {
                      const remaining = item.quantity_ordered - item.quantity_received;
                      const currentInput =
                        receiveForm.data.items.find((r) => r.id === item.id)?.quantity_to_receive ?? 0;

                      return (
                        <tr key={item.id}>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-gray-900 dark:text-white">{item.product?.name}</p>
                            <p className="font-mono text-xs text-gray-400">{item.product?.sku}</p>
                          </td>
                          <td className="px-3 py-3 text-right text-gray-700 dark:text-gray-300">
                            {item.quantity_ordered}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-success-600">
                            {item.quantity_received}
                          </td>
                          <td className="px-3 py-3 text-right text-gray-700 dark:text-gray-300">
                            {formatCurrency(item.unit_cost, currency)}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(item.line_total, currency)}
                          </td>
                          {canReceive && (
                            <td className="pl-3 py-3 text-right">
                              {remaining > 0 ? (
                                <input
                                  type="number"
                                  min="0"
                                  max={remaining}
                                  value={currentInput}
                                  onChange={(e) => updateReceiveQty(item.id, e.target.value)}
                                  className={`${INPUT_CLASS} ml-auto h-9 w-24 text-right`}
                                />
                              ) : (
                                <span className="text-xs text-success-600">Complete</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-4 dark:border-gray-800">
                <div>
                  {purchase.notes && <p className="text-xs text-gray-500">Notes: {purchase.notes}</p>}
                  <p className="text-base font-bold text-gray-900 dark:text-white">
                    Total Purchase Cost: {formatCurrency(purchase.total_cost, currency)}
                  </p>
                </div>

                {canReceive && (
                  <button
                    type="submit"
                    disabled={receiveForm.processing}
                    className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                  >
                    {receiveForm.processing ? 'Receiving...' : 'Receive Stock Into Store'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
