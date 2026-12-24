import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, INPUT_CLASS, SELECT_CLASS, formatDateTime, movementTypeLabel } from '../../lib/format';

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
      <Head title="Inventory History" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Stock Movement History" />

          <div className={CARD_CLASS}>
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Inventory Audit Trail</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Complete chronological log of sales deductions, purchase receipts, transfers, and adjustments.
              </p>
            </div>

            <form onSubmit={submitFilter} className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-12">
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
              <div className="md:col-span-3">
                <select value={productId} onChange={(e) => setProductId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Products</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select value={type} onChange={(e) => setType(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Types</option>
                  {movementTypes.map((t) => (
                    <option key={t} value={t}>
                      {movementTypeLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-2">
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
                  Filter
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr>
                      {['Date/Time', 'Store', 'Product', 'Type', 'Change', 'Before → After', 'User', 'Notes'].map(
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
                    {movements.data.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                          No stock movements found.
                        </td>
                      </tr>
                    )}

                    {movements.data.map((m) => (
                      <tr key={m.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                          {formatDateTime(m.created_at)}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300">{m.store?.code}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900 dark:text-white">{m.product?.name}</p>
                          <p className="font-mono text-xs text-gray-400">{m.product?.sku}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {movementTypeLabel(m.type)}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3 font-bold ${
                            m.quantity_change > 0
                              ? 'text-success-600 dark:text-success-400'
                              : 'text-error-600 dark:text-error-400'
                          }`}
                        >
                          {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                          {m.quantity_before} → <strong>{m.quantity_after}</strong>
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.user?.name}</td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs text-gray-500" title={m.notes ?? ''}>
                          {m.notes || '—'}
                        </td>
                      </tr>
                    ))}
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
