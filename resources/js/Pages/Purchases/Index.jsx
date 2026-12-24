import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { EmptyState, PageHeader, StatusBadge } from '../../Components/UI';
import { IconFilter, IconPlus, IconTruck } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
  formatDate,
} from '../../lib/format';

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
      <Head title="Purchase Orders" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Purchase Orders"
            subtitle="Record supplier replenishments, track landed unit costs, and receive stock directly into branches."
            breadcrumb="Purchase Orders"
            actions={
              <Link href="/purchases/create" className={BTN_PRIMARY}>
                <IconPlus className="h-4 w-4" />
                Record Purchase Order
              </Link>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <form onSubmit={submitFilter} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Branches</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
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
                <button type="submit" className={`${BTN_PRIMARY} w-full`}>
                  <IconFilter className="h-4 w-4" />
                  Filter
                </button>
              </div>
            </form>

            <div className={TABLE_WRAP_CLASS}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>PO #</th>
                      <th className={TH_CLASS}>Date</th>
                      <th className={TH_CLASS}>Branch</th>
                      <th className={TH_CLASS}>Supplier</th>
                      <th className={`${TH_CLASS} text-right`}>Lines</th>
                      <th className={`${TH_CLASS} text-right`}>Total Cost</th>
                      <th className={TH_CLASS}>Status</th>
                      <th className={TH_CLASS}>Created By</th>
                      <th className={`${TH_CLASS} text-right`}>Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm tabular-nums dark:divide-gray-800 dark:bg-transparent">
                    {purchases.data.length === 0 ? (
                      <tr>
                        <td colSpan={9}>
                          <EmptyState
                            icon={<IconTruck className="h-5 w-5" />}
                            title="No purchase orders recorded"
                            description="Create a purchase order to replenish branch inventory from your suppliers."
                            action={
                              <Link href="/purchases/create" className={BTN_PRIMARY}>
                                <IconPlus className="h-4 w-4" />
                                Record Purchase Order
                              </Link>
                            }
                          />
                        </td>
                      </tr>
                    ) : (
                      purchases.data.map((po) => {
                        const needsReceive = po.status === 'ordered' || po.status === 'partial';

                        return (
                          <tr key={po.id} className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                              <Link href={`/purchases/${po.id}`} className="hover:underline">
                                {po.purchase_number}
                              </Link>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-xs text-gray-500">
                              {formatDate(po.purchase_date)}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                {po.store?.code}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">
                              {po.supplier?.name}
                            </td>
                            <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                              {po.items_count}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-gray-900 dark:text-white">
                              {formatCurrency(po.total_cost, currency)}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={po.status} />
                            </td>
                            <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">{po.user?.name}</td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <Link
                                href={`/purchases/${po.id}`}
                                className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                  needsReceive
                                    ? 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300'
                                    : 'border border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300'
                                }`}
                              >
                                {needsReceive ? 'Receive Stock' : 'View PO'}
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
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
