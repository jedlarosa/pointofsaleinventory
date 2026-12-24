import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  EmptyState,
  FormErrors,
  PageHeader,
  StatusBadge,
  StockLevelBar,
  ToggleSwitch,
} from '../../Components/UI';
import { IconFilter, IconHistory, IconLayers, IconTransfer } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TEXTAREA_CLASS,
  TH_CLASS,
} from '../../lib/format';

export default function InventoryIndex({ inventories, stores, categories, products, lowStockCount, filters }) {
  const { flash } = usePage().props;

  const [storeId, setStoreId] = useState(filters?.store_id ?? '');
  const [categoryId, setCategoryId] = useState(filters?.category_id ?? '');
  const [search, setSearch] = useState(filters?.search ?? '');
  const [lowStock, setLowStock] = useState(Boolean(filters?.low_stock));
  const [selectedRowId, setSelectedRowId] = useState(null);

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
    setSelectedRowId(row.id);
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
          <PageHeader
            title="Inventory Management"
            subtitle="Monitor independent per-branch stock quantities, reorder thresholds, and manual adjustments."
            breadcrumb="Inventory"
            actions={
              <>
                {lowStockCount > 0 && (
                  <span className="inline-flex h-10.5 items-center gap-2 rounded-xl bg-error-50 px-3.5 text-xs font-bold text-error-700 ring-1 ring-inset ring-error-200 dark:bg-error-500/15 dark:text-error-300 dark:ring-error-500/30">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-error-500" />
                    {lowStockCount} Low-Stock Alert{lowStockCount === 1 ? '' : 's'}
                  </span>
                )}
                <Link href="/inventory/transfers" className={BTN_SECONDARY}>
                  <IconTransfer className="h-4 w-4" />
                  Transfers
                </Link>
                <Link href="/inventory/movements" className={BTN_SECONDARY}>
                  <IconHistory className="h-4 w-4" />
                  Audit Log
                </Link>
              </>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Stock Table */}
            <div className={`${CARD_CLASS} xl:col-span-8`}>
              <form onSubmit={applyFilter} className="mb-5 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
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
                      <option value="">All Branches</option>
                      {stores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.code} — {store.name}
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
                    <button type="submit" className={`${BTN_PRIMARY} w-full`}>
                      <IconFilter className="h-4 w-4" />
                      Filter
                    </button>
                  </div>
                </div>

                <ToggleSwitch
                  checked={lowStock}
                  onChange={(val) => {
                    setLowStock(val);
                    router.get(
                      '/inventory',
                      { store_id: storeId, category_id: categoryId, search, low_stock: val ? 1 : '' },
                      { preserveState: true, replace: true },
                    );
                  }}
                  label="Show low-stock alerts only"
                  description="Filter table to items at or below their branch reorder point"
                />
              </form>

              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Branch</th>
                        <th className={TH_CLASS}>Product</th>
                        <th className={TH_CLASS}>Stock Health</th>
                        <th className={TH_CLASS}>Status</th>
                        <th className={`${TH_CLASS} text-right`}>Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                      {inventories.data.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            <EmptyState
                              icon={<IconLayers className="h-5 w-5" />}
                              title="No inventory records match"
                              description="Use the Stock Adjustment panel on the right to add initial stock."
                            />
                          </td>
                        </tr>
                      ) : (
                        inventories.data.map((row) => {
                          const reorder = row.reorder_level ?? row.product?.low_stock_threshold ?? 10;
                          const isLow = row.quantity <= reorder;
                          const isSelected = selectedRowId === row.id;

                          return (
                            <tr
                              key={row.id}
                              className={`transition ${
                                isSelected
                                  ? 'bg-brand-50/50 dark:bg-brand-500/10'
                                  : 'hover:bg-gray-50/70 dark:hover:bg-white/[0.02]'
                              }`}
                            >
                              <td className="px-4 py-3.5">
                                <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                  {row.store?.code}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-semibold text-gray-900 dark:text-white">{row.product?.name}</p>
                                <p className="font-mono text-[11px] text-gray-400">{row.product?.sku}</p>
                              </td>
                              <td className="px-4 py-3.5">
                                <StockLevelBar
                                  quantity={row.quantity}
                                  threshold={reorder}
                                  unit={row.product?.unit}
                                />
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={isLow ? 'low' : 'healthy'} label={isLow ? 'Low Stock' : 'Healthy'} />
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => quickSelectRow(row)}
                                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    isSelected
                                      ? 'bg-brand-500 text-white'
                                      : 'border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300'
                                  }`}
                                >
                                  {isSelected ? 'Selected' : 'Adjust'}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination links={inventories.links} />
            </div>

            {/* Sticky Stock Adjustment Drawer */}
            <div className="xl:col-span-4">
              <div className={`${CARD_CLASS} sticky top-24`}>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Stock Adjustment</h3>
                <p className="mb-5 mt-1 text-xs text-gray-500">
                  Every adjustment writes an immutable audit log with your account and before/after count.
                </p>

                <FormErrors errors={adjustForm.errors} />

                <form onSubmit={submitAdjustment} className="space-y-4">
                  <div>
                    <label className={LABEL_CLASS}>Target Branch *</label>
                    <select
                      required
                      value={adjustForm.data.store_id}
                      onChange={(e) => adjustForm.setData('store_id', e.target.value)}
                      className={SELECT_CLASS}
                    >
                      {stores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.code} — {store.name}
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

                  {/* Direction Segmented Control */}
                  <div>
                    <label className={LABEL_CLASS}>Adjustment Direction *</label>
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                      <button
                        type="button"
                        onClick={() => adjustForm.setData('direction', 'in')}
                        className={`rounded-lg py-2 text-xs font-bold transition ${
                          adjustForm.data.direction === 'in'
                            ? 'bg-success-600 text-white shadow-theme-xs'
                            : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                        }`}
                      >
                        + Stock In
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustForm.setData('direction', 'out')}
                        className={`rounded-lg py-2 text-xs font-bold transition ${
                          adjustForm.data.direction === 'out'
                            ? 'bg-error-600 text-white shadow-theme-xs'
                            : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                        }`}
                      >
                        − Stock Out
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={LABEL_CLASS}>Quantity *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={adjustForm.data.quantity}
                        onChange={(e) => adjustForm.setData('quantity', Number(e.target.value))}
                        className={`${INPUT_CLASS} font-bold tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Reorder Min</label>
                      <input
                        type="number"
                        min="0"
                        value={adjustForm.data.reorder_level}
                        onChange={(e) => adjustForm.setData('reorder_level', e.target.value)}
                        placeholder="Optional"
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Audit Reason / Notes *</label>
                    <textarea
                      rows={2}
                      required
                      value={adjustForm.data.notes}
                      onChange={(e) => adjustForm.setData('notes', e.target.value)}
                      placeholder="e.g., Physical cycle count reconciliation, damaged stock write-off"
                      className={TEXTAREA_CLASS}
                    />
                  </div>

                  <button type="submit" disabled={adjustForm.processing} className={`${BTN_PRIMARY} w-full`}>
                    {adjustForm.processing ? 'Applying...' : 'Apply Stock Adjustment'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
