import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SELECT_CLASS, formatDateTime } from '../../lib/format';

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
          <Breadcrumb pageName="Stock Transfers" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Transfer Form */}
            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <h3 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">New Store-to-Store Transfer</h3>
              <p className="mb-5 text-xs text-gray-500 dark:text-gray-400">
                Atomically deducts stock from the source store and adds it to the destination store.
              </p>

              {stores.length < 2 ? (
                <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/15 dark:text-warning-300">
                  You need access to at least 2 active stores to transfer stock between branches.
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  {Object.keys(errors).length > 0 && (
                    <div className="rounded-xl border border-error-200 bg-error-50 p-3 text-xs text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
                      {Object.values(errors).map((err, i) => (
                        <p key={i}>{err}</p>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>From Store (Source) *</label>
                      <select
                        required
                        value={data.from_store_id}
                        onChange={(e) => setData('from_store_id', e.target.value)}
                        className={SELECT_CLASS}
                      >
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} - {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>To Store (Destination) *</label>
                      <select
                        required
                        value={data.to_store_id}
                        onChange={(e) => setData('to_store_id', e.target.value)}
                        className={SELECT_CLASS}
                      >
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} - {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Products to Transfer *</label>
                      <button
                        type="button"
                        onClick={addItemRow}
                        className="text-xs font-semibold text-brand-500 hover:underline"
                      >
                        + Add Row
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
                            className={`${INPUT_CLASS} w-24`}
                          />
                          {data.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItemRow(idx)}
                              className="h-11 rounded-lg border border-error-400 px-2.5 text-xs font-medium text-error-600"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Transfer Notes</label>
                    <textarea
                      rows={2}
                      value={data.notes}
                      onChange={(e) => setData('notes', e.target.value)}
                      placeholder="Optional delivery or dispatch reference"
                      className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                  >
                    {processing ? 'Processing Transfer...' : 'Complete Stock Transfer'}
                  </button>
                </form>
              )}
            </div>

            {/* Transfer History */}
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Transfer History</h3>
                <Link href="/inventory/movements" className="text-sm font-medium text-brand-500 hover:underline">
                  Full Movement Log →
                </Link>
              </div>

              <div className="space-y-3">
                {transfers.data.length === 0 && (
                  <p className="py-8 text-center text-sm text-gray-500">No stock transfers recorded yet.</p>
                )}

                {transfers.data.map((trf) => (
                  <div
                    key={trf.id}
                    className="rounded-xl border border-gray-200 p-4 dark:border-gray-800 dark:bg-gray-900/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                          {trf.transfer_number}
                        </span>
                        <span className="ml-2 text-xs text-gray-500">{formatDateTime(trf.transferred_at)}</span>
                      </div>
                      <span className="rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-medium text-success-600 dark:bg-success-500/15 dark:text-success-400">
                        {trf.from_store?.code} → {trf.to_store?.code}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-gray-500">
                      {trf.from_store?.name} → {trf.to_store?.name} · Processed by <strong>{trf.user?.name}</strong>
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {trf.items?.map((item) => (
                        <span
                          key={item.id}
                          className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        >
                          {item.product?.name} × {item.quantity}
                        </span>
                      ))}
                    </div>

                    {trf.notes && <p className="mt-2 text-xs italic text-gray-500">“{trf.notes}”</p>}
                  </div>
                ))}
              </div>

              <Pagination links={transfers.links} />
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
