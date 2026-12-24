import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Pagination from '../../Components/Pagination';
import { EmptyState, PageHeader } from '../../Components/UI';
import { IconFilter, IconHistory } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatDateTime,
  movementBadgeClass,
  movementTypeLabel,
} from '../../lib/format';

const movementTypes = [
  'initial_stock',
  'sale',
  'sale_void',
  'sale_refund',
  'purchase_receive',
  'adjustment_in',
  'adjustment_out',
  'transfer_out',
  'transfer_in',
];

export default function InventoryMovements({ movements, stores, products, filters }) {
  const [storeId, setStoreId] = useState(filters?.store_id ?? '');
  const [productId, setProductId] = useState(filters?.product_id ?? '');
  const [type, setType] = useState(filters?.type ?? '');
  const [dateFrom, setDateFrom] = useState(filters?.date_from ?? '');
  const [dateTo, setDateTo] = useState(filters?.date_to ?? '');

  const submitFilter = (event) => {
    event.preventDefault();
    router.get(
      '/inventory/movements',
      { store_id: storeId, product_id: productId, type, date_from: dateFrom, date_to: dateTo },
      { preserveState: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout>
      <Head title="Stock Movement History" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Stock Movement History"
            subtitle="Complete chronological inventory ledger tracking every sale deduction, PO receive, transfer, and adjustment."
            breadcrumb={[
              { label: 'Inventory', href: '/inventory' },
              { label: 'Stock History' },
            ]}
          />

          <div className={CARD_CLASS}>
            <form onSubmit={submitFilter} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-2">
                <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Branches</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3">
                <select value={productId} onChange={(e) => setProductId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Products</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <select value={type} onChange={(e) => setType(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Types</option>
                  {movementTypes.map((t) => (
                    <option key={t} value={t}>
                      {movementTypeLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <input
                  type="date"
                  aria-label="Date from"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="lg:col-span-2">
                <input
                  type="date"
                  aria-label="Date to"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-1">
                <button type="submit" aria-label="Apply filters" className={`${BTN_PRIMARY} w-full px-3`}>
                  <IconFilter className="h-4 w-4" />
                </button>
              </div>
            </form>

            <div className={TABLE_WRAP_CLASS}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>Timestamp</th>
                      <th className={TH_CLASS}>Branch</th>
                      <th className={TH_CLASS}>Product</th>
                      <th className={TH_CLASS}>Event Type</th>
                      <th className={`${TH_CLASS} text-right`}>Delta</th>
                      <th className={`${TH_CLASS} text-right`}>Balance</th>
                      <th className={TH_CLASS}>User</th>
                      <th className={TH_CLASS}>Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm tabular-nums dark:divide-gray-800 dark:bg-transparent">
                    {movements.data.length === 0 ? (
                      <tr>
                        <td colSpan={8}>
                          <EmptyState
                            icon={<IconHistory className="h-5 w-5" />}
                            title="No movements found"
                            description="Inventory events matching your filters will appear here."
                          />
                        </td>
                      </tr>
                    ) : (
                      movements.data.map((m) => (
                        <tr key={m.id} className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                            {formatDateTime(m.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {m.store?.code}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-gray-900 dark:text-white">{m.product?.name}</p>
                            <p className="font-mono text-[11px] text-gray-400">{m.product?.sku}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${movementBadgeClass(
                                m.type,
                              )}`}
                            >
                              {movementTypeLabel(m.type)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <span
                              className={`inline-block rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${
                                m.quantity_change > 0
                                  ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400'
                                  : 'bg-error-50 text-error-700 dark:bg-error-500/15 dark:text-error-400'
                              }`}
                            >
                              {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-gray-500">
                            {m.quantity_before} → <strong className="text-gray-900 dark:text-white">{m.quantity_after}</strong>
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300">{m.user?.name}</td>
                          <td className="max-w-xs truncate px-4 py-3 text-xs text-gray-500" title={m.notes ?? ''}>
                            {m.notes || '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={movements.links} />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
