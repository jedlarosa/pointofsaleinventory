import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, SELECT_CLASS, formatCurrency, formatDate, statusBadgeClass } from '../../lib/format';

export default function PurchasesIndex({ purchases, stores, suppliers, filters }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [storeId, setStoreId] = useState(filters?.store_id ?? '');
  const [supplierId, setSupplierId] = useState(filters?.supplier_id ?? '');
  const [status, setStatus] = useState(filters?.status ?? '');

  const submitFilter = (event) => {
    event.preventDefault();
    router.get(
      '/purchases',
      { store_id: storeId, supplier_id: supplierId, status },
      { preserveState: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout>
      <Head title="Purchases" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Purchase Orders" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Purchase History</h3>
                <p className="text-sm text-gray-500">Record supplier orders, track costs, and receive stock into branches.</p>
              </div>
              <Link
                href="/purchases/create"
                className="inline-flex h-11 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
              >
                + Record Purchase
              </Link>
            </div>

            <form onSubmit={submitFilter} className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Stores</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Suppliers</option>
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Statuses</option>
                  <option value="ordered">Ordered (Pending)</option>
                  <option value="partial">Partially Received</option>
                  <option value="received">Received</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="h-11 w-full rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Filter
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr>
                      {['PO #', 'Date', 'Store', 'Supplier', 'Items', 'Total Cost', 'Status', 'Created By', 'Action'].map(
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
                    {purchases.data.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                          No purchase orders recorded yet.
                        </td>
                      </tr>
                    )}

                    {purchases.data.map((po) => (
                      <tr key={po.id}>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                          <Link href={`/purchases/${po.id}`}>{po.purchase_number}</Link>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-gray-600 dark:text-gray-300">
                          {formatDate(po.purchase_date)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-700 dark:text-gray-300">{po.store?.code}</td>
                        <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-white">{po.supplier?.name}</td>
                        <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">{po.items_count}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-gray-900 dark:text-white">
                          {formatCurrency(po.total_cost, currency)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusBadgeClass(
                              po.status,
                            )}`}
                          >
                            {po.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">{po.user?.name}</td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/purchases/${po.id}`}
                            className="rounded-lg border border-brand-500 px-3 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                          >
                            {po.status === 'ordered' || po.status === 'partial' ? 'Receive Stock' : 'View'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={purchases.links} />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
