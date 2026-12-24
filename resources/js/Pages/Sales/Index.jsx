import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { EmptyState, PageHeader, PaymentBadge, StatusBadge } from '../../Components/UI';
import { IconFilter, IconPos, IconPrinter, IconReceipt } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
  formatDateTime,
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

  const hasFilters = Boolean(storeId || search || status || paymentMethodId || dateFrom || dateTo);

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

  const resetFilters = () => {
    setStoreId('');
    setSearch('');
    setStatus('');
    setPaymentMethodId('');
    setDateFrom('');
    setDateTo('');
    router.get('/sales', {}, { preserveState: true, replace: true });
  };

  return (
    <AuthenticatedLayout>
      <Head title="Sales History" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Sales Transactions"
            subtitle="Inspect receipts, payment splits, and authorized void or refund logs across your branches."
            breadcrumb="Sales History"
            actions={
              <Link href="/pos" className={BTN_PRIMARY}>
                <IconPos className="h-4 w-4" />
                New POS Sale
              </Link>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <form onSubmit={submitFilter} className="mb-5 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Receipt # or customer name..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="lg:col-span-3">
                  <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                    <option value="">All Branches</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <select
                    value={paymentMethodId}
                    onChange={(e) => setPaymentMethodId(e.target.value)}
                    className={SELECT_CLASS}
                  >
                    <option value="">All Payment Methods</option>
                    {paymentMethods.map((pm) => (
                      <option key={pm.id} value={pm.id}>
                        {pm.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className={SELECT_CLASS}>
                    <option value="">All Status</option>
                    <option value="completed">Completed</option>
                    <option value="voided">Voided</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="w-full sm:w-44">
                  <input
                    type="date"
                    aria-label="Date from"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <span className="hidden text-xs font-medium text-gray-400 sm:inline">to</span>
                <div className="w-full sm:w-44">
                  <input
                    type="date"
                    aria-label="Date to"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <button type="submit" className={BTN_PRIMARY}>
                  <IconFilter className="h-4 w-4" />
                  Apply Filters
                </button>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </form>

            <div className={TABLE_WRAP_CLASS}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>Receipt #</th>
                      <th className={TH_CLASS}>Date / Time</th>
                      <th className={TH_CLASS}>Branch</th>
                      <th className={TH_CLASS}>Cashier</th>
                      <th className={TH_CLASS}>Customer</th>
                      <th className={TH_CLASS}>Payment</th>
                      <th className={`${TH_CLASS} text-right`}>Total</th>
                      <th className={TH_CLASS}>Status</th>
                      <th className={`${TH_CLASS} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                    {sales.data.length === 0 ? (
                      <tr>
                        <td colSpan={9}>
                          <EmptyState
                            icon={<IconReceipt className="h-5 w-5" />}
                            title="No matching sales transactions"
                            description="Adjust your search filters or start a new POS checkout."
                          />
                        </td>
                      </tr>
                    ) : (
                      sales.data.map((sale) => (
                        <tr key={sale.id} className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                            <Link href={`/sales/${sale.id}`} className="hover:underline">
                              {sale.transaction_number}
                            </Link>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-gray-500 tabular-nums">
                            {formatDateTime(sale.sold_at)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {sale.store?.code}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-gray-700 dark:text-gray-300">
                            {sale.user?.name}
                          </td>
                          <td className="px-4 py-3.5 text-gray-600 dark:text-gray-400">
                            {sale.customer_name || 'Walk-in'}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap gap-1">
                              {sale.payments?.map((p) => (
                                <PaymentBadge
                                  key={p.id}
                                  name={p.payment_method?.name}
                                  code={p.payment_method?.code}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-gray-900 tabular-nums dark:text-white">
                            {formatCurrency(sale.total_amount, currency)}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={sale.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/sales/${sale.id}`}
                                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                              >
                                Details
                              </Link>
                              <Link
                                href={`/sales/${sale.id}/receipt`}
                                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300"
                              >
                                <IconPrinter className="h-3.5 w-3.5" />
                                Receipt
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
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
