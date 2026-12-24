import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
  formatCurrency,
  formatDateTime,
  statusBadgeClass,
} from '../../lib/format';

export default function SalesIndex({ sales, stores, paymentMethods, filters }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [storeId, setStoreId] = useState(filters?.store_id ?? '');
  const [search, setSearch] = useState(filters?.search ?? '');
  const [status, setStatus] = useState(filters?.status ?? '');
  const [paymentMethodId, setPaymentMethodId] = useState(filters?.payment_method_id ?? '');
  const [dateFrom, setDateFrom] = useState(filters?.date_from ?? '');
  const [dateTo, setDateTo] = useState(filters?.date_to ?? '');

  const submitFilter = (event) => {
    event.preventDefault();
    router.get(
      '/sales',
      {
        store_id: storeId,
        search,
        status,
        payment_method_id: paymentMethodId,
        date_from: dateFrom,
        date_to: dateTo,
      },
      { preserveState: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout>
      <Head title="Sales History" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Sales Transactions" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Transaction History</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Review sales receipts, payment methods, and authorized void/refund records.
                </p>
              </div>
              <Link
                href="/pos"
                className="inline-flex h-11 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
              >
                + New POS Sale
              </Link>
            </div>

            <form onSubmit={submitFilter} className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-3">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Receipt # or customer..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-2">
                <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Stores</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select
                  value={paymentMethodId}
                  onChange={(e) => setPaymentMethodId(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">All Payments</option>
                  {paymentMethods.map((pm) => (
                    <option key={pm.id} value={pm.id}>
                      {pm.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-1">
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={SELECT_CLASS}>
                  <option value="">Status</option>
                  <option value="completed">Completed</option>
                  <option value="voided">Voided</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div className="md:col-span-1.5">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-1.5">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-1">
                <button
                  type="submit"
                  className="h-11 w-full rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Go
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr>
                      {['Transaction #', 'Date / Time', 'Store', 'Cashier', 'Customer', 'Payment', 'Total', 'Status', 'Actions'].map(
                        (h) => (
                          <th
                            key={h}
                            className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                          >
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                    {sales.data.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                          No sales transactions found.
                        </td>
                      </tr>
                    )}

                    {sales.data.map((sale) => (
                      <tr key={sale.id}>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                          <Link href={`/sales/${sale.id}`}>{sale.transaction_number}</Link>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-gray-500">
                          {formatDateTime(sale.sold_at)}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                          {sale.store?.code}
                        </td>
                        <td className="px-4 py-3.5 text-gray-700 dark:text-gray-300">{sale.user?.name}</td>
                        <td className="px-4 py-3.5 text-gray-600 dark:text-gray-400">
                          {sale.customer_name || 'Walk-in'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">
                          {sale.payments?.map((p) => p.payment_method?.name).join(', ')}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-gray-900 dark:text-white">
                          {formatCurrency(sale.total_amount, currency)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusBadgeClass(
                              sale.status,
                            )}`}
                          >
                            {sale.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/sales/${sale.id}`}
                              className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                            >
                              Details
                            </Link>
                            <Link
                              href={`/sales/${sale.id}/receipt`}
                              className="rounded-lg border border-brand-500 px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                            >
                              Receipt
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={sales.links} />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
