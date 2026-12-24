import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SELECT_CLASS, formatCurrency } from '../../lib/format';

export default function PurchaseCreate({ stores, suppliers, products, today }) {
  const { settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const firstProduct = products[0];

  const { data, setData, post, processing, errors } = useForm({
    store_id: stores[0]?.id ? String(stores[0].id) : '',
    supplier_id: suppliers[0]?.id ? String(suppliers[0].id) : '',
    purchase_date: today,
    notes: '',
    receive_now: true,
    items: firstProduct
      ? [
          {
            product_id: String(firstProduct.id),
            quantity_ordered: 10,
            unit_cost: Number(firstProduct.purchase_price),
          },
        ]
      : [],
  });

  const addItem = () => {
    if (!firstProduct) {
      return;
    }
    setData('items', [
      ...data.items,
      {
        product_id: String(firstProduct.id),
        quantity_ordered: 1,
        unit_cost: Number(firstProduct.purchase_price),
      },
    ]);
  };

  const updateItem = (idx, field, value) => {
    setData(
      'items',
      data.items.map((row, i) => {
        if (i !== idx) {
          return row;
        }
        if (field === 'product_id') {
          const prod = products.find((p) => String(p.id) === String(value));

          return {
            ...row,
            product_id: value,
            unit_cost: prod ? Number(prod.purchase_price) : row.unit_cost,
          };
        }

        return { ...row, [field]: value };
      }),
    );
  };

  const removeItem = (idx) => {
    if (data.items.length <= 1) {
      return;
    }
    setData(
      'items',
      data.items.filter((_, i) => i !== idx),
    );
  };

  const totalCost = data.items.reduce(
    (sum, item) => sum + (Number(item.quantity_ordered) || 0) * (Number(item.unit_cost) || 0),
    0,
  );

  const submit = (event) => {
    event.preventDefault();
    post('/purchases');
  };

  return (
    <AuthenticatedLayout>
      <Head title="Record Purchase" />

      <main>
        <div className="mx-auto max-w-4xl p-4 md:p-6">
          <Breadcrumb pageName="New Purchase Order" />

          <div className={CARD_CLASS}>
            <h3 className="mb-6 text-lg font-semibold text-gray-800 dark:text-white/90">Record Supplier Purchase</h3>

            {Object.keys(errors).length > 0 && (
              <div className="mb-5 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700">
                {Object.values(errors).map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

            <form onSubmit={submit} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Destination Store *</label>
                  <select
                    required
                    value={data.store_id}
                    onChange={(e) => setData('store_id', e.target.value)}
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
                  <label className={LABEL_CLASS}>Supplier *</label>
                  <select
                    required
                    value={data.supplier_id}
                    onChange={(e) => setData('supplier_id', e.target.value)}
                    className={SELECT_CLASS}
                  >
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Purchase Date *</label>
                  <input
                    type="date"
                    required
                    value={data.purchase_date}
                    onChange={(e) => setData('purchase_date', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Line Items */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-semibold text-gray-800 dark:text-white/90">Purchase Items *</label>
                  <button type="button" onClick={addItem} className="text-xs font-semibold text-brand-500 hover:underline">
                    + Add Product Line
                  </button>
                </div>

                <div className="space-y-3">
                  {data.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 p-3 sm:grid-cols-12 dark:border-gray-800"
                    >
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-xs text-gray-500">Product</label>
                        <select
                          value={item.product_id}
                          onChange={(e) => updateItem(idx, 'product_id', e.target.value)}
                          className={SELECT_CLASS}
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.sku})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs text-gray-500">Qty</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity_ordered}
                          onChange={(e) => updateItem(idx, 'quantity_ordered', Number(e.target.value))}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-xs text-gray-500">Unit Cost ({currency})</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={item.unit_cost}
                          onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="flex items-end justify-between sm:col-span-2">
                        <span className="pb-2.5 text-sm font-bold text-gray-900 dark:text-white">
                          {formatCurrency(Number(item.quantity_ordered) * Number(item.unit_cost), currency)}
                        </span>
                        {data.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="h-11 rounded-lg border border-error-400 px-2.5 text-xs text-error-600"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Notes / Supplier Invoice #</label>
                <textarea
                  rows={2}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-3 rounded-xl bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-gray-900/50">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={data.receive_now}
                    onChange={(e) => setData('receive_now', e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-500"
                  />
                  Receive purchased stock into store inventory immediately
                </label>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Total Purchase Cost</p>
                  <p className="text-xl font-bold text-brand-600 dark:text-brand-400">
                    {formatCurrency(totalCost, currency)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={processing}
                  className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {processing ? 'Saving...' : 'Save Purchase Order'}
                </button>
                <Link
                  href="/purchases"
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
