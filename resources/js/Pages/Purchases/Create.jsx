import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { FormErrors, PageHeader, ToggleSwitch } from '../../Components/UI';
import { IconPlus, IconTrash } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  TEXTAREA_CLASS,
  formatCurrency,
} from '../../lib/format';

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
      <Head title="Record Purchase Order" />

      <main>
        <div className="mx-auto max-w-4xl p-4 md:p-6">
          <PageHeader
            title="New Purchase Order"
            subtitle="Order stock from a supplier and optionally receive it immediately into your branch ledger."
            breadcrumb={[
              { label: 'Purchase Orders', href: '/purchases' },
              { label: 'New PO' },
            ]}
          />

          <div className={CARD_CLASS}>
            <FormErrors errors={errors} />

            <form onSubmit={submit} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Destination Branch *</label>
                  <select
                    required
                    value={data.store_id}
                    onChange={(e) => setData('store_id', e.target.value)}
                    className={SELECT_CLASS}
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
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
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">Purchase Line Items</h4>
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300"
                  >
                    <IconPlus className="h-3.5 w-3.5" />
                    Add Product
                  </button>
                </div>

                <div className="space-y-3">
                  {data.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200/80 bg-gray-50/60 p-3.5 sm:grid-cols-12 dark:border-gray-800 dark:bg-gray-950/40"
                    >
                      <div className="sm:col-span-5">
                        <label className={LABEL_CLASS}>Product</label>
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
                        <label className={LABEL_CLASS}>Qty</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity_ordered}
                          onChange={(e) => updateItem(idx, 'quantity_ordered', Number(e.target.value))}
                          className={`${INPUT_CLASS} text-right font-bold tabular-nums`}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className={LABEL_CLASS}>Unit Cost ({currency})</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={item.unit_cost}
                          onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)}
                          className={`${INPUT_CLASS} text-right tabular-nums`}
                        />
                      </div>
                      <div className="flex items-end justify-between gap-2 sm:col-span-2">
                        <span className="pb-2 text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                          {formatCurrency(Number(item.quantity_ordered) * Number(item.unit_cost), currency)}
                        </span>
                        {data.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="flex h-10.5 w-9 items-center justify-center rounded-xl border border-error-200 text-error-600 hover:bg-error-50 dark:border-error-500/30"
                          >
                            <IconTrash className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Supplier Invoice / Delivery Notes</label>
                <textarea
                  rows={2}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Optional delivery receipt #, supplier invoice reference"
                  className={TEXTAREA_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                <div className="md:col-span-7">
                  <ToggleSwitch
                    checked={data.receive_now}
                    onChange={(val) => setData('receive_now', val)}
                    label="Receive stock immediately"
                    description="Adds all ordered units to branch inventory right away and updates latest cost price."
                  />
                </div>
                <div className="rounded-2xl bg-gray-950 px-5 py-4 text-right text-white md:col-span-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Total Purchase Cost
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold tabular-nums">
                    {formatCurrency(totalCost, currency)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button type="submit" disabled={processing} className={BTN_PRIMARY}>
                  {processing ? 'Saving...' : 'Save Purchase Order'}
                </button>
                <Link href="/purchases" className={BTN_SECONDARY}>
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
