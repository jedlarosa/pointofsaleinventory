import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SELECT_CLASS } from '../../lib/format';

export default function InventoryIndex({ inventories, stores, categories, products, lowStockCount, filters }) {
  const { flash } = usePage().props;

  const [storeId, setStoreId] = useState(filters?.store_id ?? '');
  const [categoryId, setCategoryId] = useState(filters?.category_id ?? '');
  const [search, setSearch] = useState(filters?.search ?? '');
  const [lowStock, setLowStock] = useState(Boolean(filters?.low_stock));

  const adjustForm = useForm({
    store_id: stores[0]?.id ? String(stores[0].id) : '',
    product_id: products[0]?.id ? String(products[0].id) : '',
    direction: 'in',
    quantity: 1,
    reorder_level: '',
    notes: '',
  });

  const applyFilter = (event) => {
    event?.preventDefault();
    router.get(
      '/inventory',
      {
        store_id: storeId,
        category_id: categoryId,
        search,
        low_stock: lowStock ? 1 : '',
      },
      { preserveState: true, replace: true },
    );
  };

  const quickSelectRow = (row) => {
    adjustForm.setData({
      ...adjustForm.data,
      store_id: String(row.store_id),
      product_id: String(row.product_id),
      reorder_level: String(row.reorder_level ?? row.product?.low_stock_threshold ?? ''),
    });
  };

  const submitAdjustment = (event) => {
    event.preventDefault();
    adjustForm.post('/inventory/adjust', {
      preserveScroll: true,
      onSuccess: () => adjustForm.setData({ ...adjustForm.data, quantity: 1, notes: '' }),
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title="Inventory Management" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <Breadcrumb pageName="Inventory Management" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          {/* Quick Action Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {lowStockCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-error-50 px-3 py-1 text-xs font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-400">
                  {lowStockCount} Low-Stock Alert{lowStockCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/inventory/transfers"
                className="rounded-lg border border-brand-500 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
              >
                Transfer Stock Between Stores
              </Link>
              <Link
                href="/inventory/movements"
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
              >
                View Stock History
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Stock Table */}
            <div className={`${CARD_CLASS} xl:col-span-8`}>
              <form onSubmit={applyFilter} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search product, SKU, barcode..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-3">
                  <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                    <option value="">All Accessible Stores</option>
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.code} - {store.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={SELECT_CLASS}>
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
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
                <div className="sm:col-span-12">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={lowStock}
                      onChange={(e) => setLowStock(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-brand-500"
                    />
                    Show low-stock alerts only
                  </label>
                </div>
              </form>

              <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/40">
                      <tr>
                        {['Store', 'Product', 'SKU', 'On Hand', 'Reorder', 'Status', 'Action'].map((h) => (
                          <th
                            key={h}
                            className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                      {inventories.data.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                            No inventory records found. Use the Stock Adjustment panel to initialize stock.
                          </td>
                        </tr>
                      )}
                      {inventories.data.map((row) => {
                        const reorder = row.reorder_level ?? row.product?.low_stock_threshold ?? 10;
                        const isLow = row.quantity <= reorder;

                        return (
                          <tr key={row.id}>
                            <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300">
                              <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold dark:bg-gray-800">
                                {row.store?.code}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                              {row.product?.name}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.product?.sku}</td>
                            <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                              {row.quantity} {row.product?.unit}
                            </td>
                            <td className="px-4 py-3 text-gray-500">{reorder}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                  isLow
                                    ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400'
                                    : 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400'
                                }`}
                              >
                                {isLow ? 'Low Stock' : 'OK'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => quickSelectRow(row)}
                                className="rounded-lg border border-brand-500 px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                              >
                                Adjust
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination links={inventories.links} />
            </div>

            {/* Stock Adjustment Form */}
            <div className={`${CARD_CLASS} xl:col-span-4`}>
              <h3 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">Stock Adjustment</h3>
              <p className="mb-5 text-xs text-gray-500 dark:text-gray-400">
                Every adjustment creates a tracked movement log entry with your user ID.
              </p>

              {Object.keys(adjustForm.errors).length > 0 && (
                <div className="mb-4 rounded-xl border border-error-200 bg-error-50 p-3 text-xs text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
                  {Object.values(adjustForm.errors).map((err, i) => (
                    <p key={i}>{err}</p>
                  ))}
                </div>
              )}

              <form onSubmit={submitAdjustment} className="space-y-4">
                <div>
                  <label className={LABEL_CLASS}>Store *</label>
                  <select
                    required
                    value={adjustForm.data.store_id}
                    onChange={(e) => adjustForm.setData('store_id', e.target.value)}
                    className={SELECT_CLASS}
                  >
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.code} - {store.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Product *</label>
                  <select
                    required
                    value={adjustForm.data.product_id}
                    onChange={(e) => adjustForm.setData('product_id', e.target.value)}
                    className={SELECT_CLASS}
                  >
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} ({prod.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={LABEL_CLASS}>Type *</label>
                    <select
                      value={adjustForm.data.direction}
                      onChange={(e) => adjustForm.setData('direction', e.target.value)}
                      className={SELECT_CLASS}
                    >
                      <option value="in">Stock In (+)</option>
                      <option value="out">Stock Out (-)</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Quantity *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={adjustForm.data.quantity}
                      onChange={(e) => adjustForm.setData('quantity', Number(e.target.value))}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Reorder Alert Level (Optional)</label>
                  <input
                    type="number"
                    min="0"
                    value={adjustForm.data.reorder_level}
                    onChange={(e) => adjustForm.setData('reorder_level', e.target.value)}
                    placeholder="Leave blank to keep current"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Reason / Notes *</label>
                  <textarea
                    rows={2}
                    required
                    value={adjustForm.data.notes}
                    onChange={(e) => adjustForm.setData('notes', e.target.value)}
                    placeholder="e.g., Physical count reconciliation, damaged item write-off"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                  />
                </div>

                <button
                  type="submit"
                  disabled={adjustForm.processing}
                  className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {adjustForm.processing ? 'Applying...' : 'Apply Stock Adjustment'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
