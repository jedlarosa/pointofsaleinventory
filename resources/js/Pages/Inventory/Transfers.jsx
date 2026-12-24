import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { EmptyState, FormErrors, PageHeader } from '../../Components/UI';
import { IconArrowRight, IconHistory, IconPlus, IconTransfer, IconTrash } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  TEXTAREA_CLASS,
  formatDateTime,
} from '../../lib/format';

export default function InventoryTransfers({ transfers, stores, products }) {
  const { flash } = usePage().props;

  const { data, setData, post, processing, errors, reset } = useForm({
    from_store_id: stores[0]?.id ? String(stores[0].id) : '',
    to_store_id: stores[1]?.id ? String(stores[1].id) : '',
    notes: '',
    items: [{ product_id: products[0]?.id ? String(products[0].id) : '', quantity: 1 }],
  });

  const getStockAtSource = (productId) => {
    const product = products.find((p) => String(p.id) === String(productId));
    const inv = product?.inventories?.find((i) => String(i.store_id) === String(data.from_store_id));

    return inv ? inv.quantity : 0;
  };

  const addItemRow = () => {
    setData('items', [...data.items, { product_id: products[0]?.id ? String(products[0].id) : '', quantity: 1 }]);
  };

  const updateItemRow = (index, field, value) => {
    setData(
      'items',
      data.items.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  };

  const removeItemRow = (index) => {
    if (data.items.length <= 1) {
      return;
    }
    setData(
      'items',
      data.items.filter((_, idx) => idx !== index),
    );
  };

  const submit = (event) => {
    event.preventDefault();
    post('/inventory/transfers', {
      preserveScroll: true,
      onSuccess: () => reset('notes'),
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title="Stock Transfers" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <PageHeader
            title="Stock Transfers"
            subtitle="Rebalance inventory atomically between branches with paired Transfer Out & Transfer In audit entries."
            breadcrumb={[
              { label: 'Inventory', href: '/inventory' },
              { label: 'Stock Transfers' },
            ]}
            actions={
              <Link href="/inventory/movements" className={BTN_SECONDARY}>
                <IconHistory className="h-4 w-4" />
                Movement Log
              </Link>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Transfer Builder */}
            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Create Branch Transfer</h3>
              <p className="mb-5 mt-1 text-xs text-gray-500">
                Stock is deducted from the source branch and added to the destination in a single DB transaction.
              </p>

              {stores.length < 2 ? (
                <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-800 dark:border-warning-500/30 dark:bg-warning-500/15 dark:text-warning-300">
                  Access to at least 2 active store branches is required to transfer stock.
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <FormErrors errors={errors} />

                  <div className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-100 bg-gray-50/80 p-3.5 sm:grid-cols-11 sm:items-end dark:border-gray-800 dark:bg-gray-950/50">
                    <div className="sm:col-span-5">
                      <label className={LABEL_CLASS}>Source Store *</label>
                      <select
                        required
                        value={data.from_store_id}
                        onChange={(e) => setData('from_store_id', e.target.value)}
                        className={SELECT_CLASS}
                      >
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} — {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="hidden justify-center pb-2.5 text-brand-500 sm:col-span-1 sm:flex">
                      <IconArrowRight className="h-4.5 w-4.5" />
                    </div>

                    <div className="sm:col-span-5">
                      <label className={LABEL_CLASS}>Destination *</label>
                      <select
                        required
                        value={data.to_store_id}
                        onChange={(e) => setData('to_store_id', e.target.value)}
                        className={SELECT_CLASS}
                      >
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} — {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label className={LABEL_CLASS}>Items to Dispatch *</label>
                      <button
                        type="button"
                        onClick={addItemRow}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                      >
                        <IconPlus className="h-3.5 w-3.5" />
                        Add Row
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {data.items.map((row, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="flex-1">
                            <select
                              value={row.product_id}
                              onChange={(e) => updateItemRow(idx, 'product_id', e.target.value)}
                              className={SELECT_CLASS}
                            >
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} (Avail: {getStockAtSource(p.id)})
                                </option>
                              ))}
                            </select>
                          </div>
                          <input
                            type="number"
                            min="1"
                            required
                            value={row.quantity}
                            onChange={(e) => updateItemRow(idx, 'quantity', Number(e.target.value))}
                            className={`${INPUT_CLASS} w-22 text-right font-bold tabular-nums`}
                          />
                          {data.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItemRow(idx)}
                              className="flex h-10.5 w-10 items-center justify-center rounded-xl border border-error-200 text-error-600 hover:bg-error-50 dark:border-error-500/30"
                            >
                              <IconTrash className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Dispatch Notes</label>
                    <textarea
                      rows={2}
                      value={data.notes}
                      onChange={(e) => setData('notes', e.target.value)}
                      placeholder="Courier, driver, or rebalancing reference"
                      className={TEXTAREA_CLASS}
                    />
                  </div>

                  <button type="submit" disabled={processing} className={`${BTN_PRIMARY} w-full`}>
                    <IconTransfer className="h-4 w-4" />
                    {processing ? 'Transferring...' : 'Complete Stock Transfer'}
                  </button>
                </form>
              )}
            </div>

            {/* Transfer Timeline */}
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <h3 className="mb-4 text-base font-bold text-gray-900 dark:text-white">Transfer History</h3>

              {transfers.data.length === 0 ? (
                <EmptyState
                  icon={<IconTransfer className="h-5 w-5" />}
                  title="No transfers recorded yet"
                  description="Completed branch-to-branch transfers will appear in this timeline."
                />
              ) : (
                <div className="space-y-3">
                  {transfers.data.map((trf) => (
                    <div
                      key={trf.id}
                      className="rounded-2xl border border-gray-200/80 bg-gray-50/50 p-4 transition hover:border-gray-300 dark:border-gray-800 dark:bg-gray-950/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                            {trf.transfer_number}
                          </span>
                          <span className="text-xs text-gray-400 tabular-nums">
                            {formatDateTime(trf.transferred_at)}
                          </span>
                        </div>

                        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 font-mono text-[11px] font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                          <span>{trf.from_store?.code}</span>
                          <IconArrowRight className="h-3 w-3" />
                          <span>{trf.to_store?.code}</span>
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs text-gray-500">
                        {trf.from_store?.name} → {trf.to_store?.name} · Processed by{' '}
                        <strong className="text-gray-700 dark:text-gray-300">{trf.user?.name}</strong>
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {trf.items?.map((item) => (
                          <span
                            key={item.id}
                            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 shadow-theme-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
                          >
                            {item.product?.name} <strong className="ml-1 text-brand-600 dark:text-brand-400">×{item.quantity}</strong>
                          </span>
                        ))}
                      </div>

                      {trf.notes && <p className="mt-2.5 text-xs italic text-gray-500">“{trf.notes}”</p>}
                    </div>
                  ))}
                </div>
              )}

              <Pagination links={transfers.links} />
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
