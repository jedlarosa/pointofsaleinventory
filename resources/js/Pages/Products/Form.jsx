import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { FormErrors, PageHeader, ProductThumb, ToggleSwitch } from '../../Components/UI';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  TEXTAREA_CLASS,
  formatCurrency,
  marginPercent,
} from '../../lib/format';

export default function ProductForm({ product, categories, brands, stores, storeStocks }) {
  const { settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const isEdit = Boolean(product);

  const initialStocks = stores.map((store) => ({
    store_id: store.id,
    store_name: store.name,
    store_code: store.code,
    quantity: Number(storeStocks?.[store.id] ?? 0),
  }));

  const { data, setData, post, processing, errors } = useForm({
    _method: isEdit ? 'put' : 'post',
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    barcode: product?.barcode ?? '',
    category_id: product?.category_id ?? '',
    brand_id: product?.brand_id ?? '',
    description: product?.description ?? '',
    purchase_price: product?.purchase_price ?? '0.00',
    selling_price: product?.selling_price ?? '0.00',
    low_stock_threshold: product?.low_stock_threshold ?? 10,
    unit: product?.unit ?? 'pcs',
    is_active: product?.is_active ?? true,
    image: null,
    initial_stocks: initialStocks.map(({ store_id, quantity }) => ({ store_id, quantity })),
  });

  const costNum = Number(data.purchase_price || 0);
  const sellNum = Number(data.selling_price || 0);
  const unitProfit = sellNum - costNum;
  const margin = marginPercent(costNum, sellNum);
  const markup = costNum > 0 ? Math.round(((sellNum - costNum) / costNum) * 1000) / 10 : 0;

  const updateInitialStock = (storeId, value) => {
    setData(
      'initial_stocks',
      data.initial_stocks.map((item) =>
        item.store_id === storeId ? { ...item, quantity: Math.max(0, Number(value || 0)) } : item,
      ),
    );
  };

  const submit = (event) => {
    event.preventDefault();
    post(isEdit ? `/products/${product.id}` : '/products', {
      forceFormData: true,
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title={isEdit ? `Edit ${product.name}` : 'Create Product'} />

      <main>
        <div className="mx-auto max-w-5xl p-4 md:p-6">
          <PageHeader
            title={isEdit ? `Edit ${product.name}` : 'New Product'}
            subtitle="Define catalog metadata, barcode, PHP pricing, and branch opening stock."
            breadcrumb={[
              { label: 'Products', href: '/products' },
              { label: isEdit ? product.sku : 'New Product' },
            ]}
          />

          <FormErrors errors={errors} />

          <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Main Details */}
            <div className={`${CARD_CLASS} space-y-5 lg:col-span-8`}>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label htmlFor="name" className={LABEL_CLASS}>
                    Product Name *
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="e.g., Kopiko Blanca 3-in-1 Coffee (10s)"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="sku" className={LABEL_CLASS}>
                    SKU *
                  </label>
                  <input
                    id="sku"
                    type="text"
                    required
                    value={data.sku}
                    onChange={(e) => setData('sku', e.target.value.toUpperCase())}
                    placeholder="e.g., BEV-KOP-001"
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>

                <div>
                  <label htmlFor="barcode" className={LABEL_CLASS}>
                    Barcode (EAN-13 / UPC)
                  </label>
                  <input
                    id="barcode"
                    type="text"
                    value={data.barcode}
                    onChange={(e) => setData('barcode', e.target.value)}
                    placeholder="Scan or enter barcode"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>

                <div>
                  <label htmlFor="category_id" className={LABEL_CLASS}>
                    Category
                  </label>
                  <select
                    id="category_id"
                    value={data.category_id}
                    onChange={(e) => setData('category_id', e.target.value)}
                    className={SELECT_CLASS}
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="brand_id" className={LABEL_CLASS}>
                    Brand
                  </label>
                  <select
                    id="brand_id"
                    value={data.brand_id}
                    onChange={(e) => setData('brand_id', e.target.value)}
                    className={SELECT_CLASS}
                  >
                    <option value="">No brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="purchase_price" className={LABEL_CLASS}>
                    Cost Price ({currency}) *
                  </label>
                  <input
                    id="purchase_price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={data.purchase_price}
                    onChange={(e) => setData('purchase_price', e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>

                <div>
                  <label htmlFor="selling_price" className={LABEL_CLASS}>
                    Selling Price ({currency}) *
                  </label>
                  <input
                    id="selling_price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={data.selling_price}
                    onChange={(e) => setData('selling_price', e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>

                <div>
                  <label htmlFor="low_stock_threshold" className={LABEL_CLASS}>
                    Low-Stock Threshold *
                  </label>
                  <input
                    id="low_stock_threshold"
                    type="number"
                    min="0"
                    required
                    value={data.low_stock_threshold}
                    onChange={(e) => setData('low_stock_threshold', e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>

                <div>
                  <label htmlFor="unit" className={LABEL_CLASS}>
                    Unit of Measure *
                  </label>
                  <input
                    id="unit"
                    type="text"
                    required
                    value={data.unit}
                    onChange={(e) => setData('unit', e.target.value)}
                    placeholder="pcs, pack, bottle, sack"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="description" className={LABEL_CLASS}>
                    Description
                  </label>
                  <textarea
                    id="description"
                    rows={2}
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    className={TEXTAREA_CLASS}
                  />
                </div>
              </div>

              {!isEdit && stores.length > 0 && (
                <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                  <p className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                    Initial Opening Stock by Branch
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {initialStocks.map((st) => {
                      const current = data.initial_stocks.find((i) => i.store_id === st.store_id)?.quantity ?? 0;

                      return (
                        <div
                          key={st.store_id}
                          className="rounded-xl border border-gray-200/90 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40"
                        >
                          <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                            <span className="font-mono text-brand-600 dark:text-brand-400">{st.store_code}</span> ·{' '}
                            {st.store_name}
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={current}
                            onChange={(e) => updateInitialStock(st.store_id, e.target.value)}
                            className={`${INPUT_CLASS} tabular-nums`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button type="submit" disabled={processing} className={BTN_PRIMARY}>
                  {processing ? 'Saving...' : isEdit ? 'Update Product' : 'Save Product'}
                </button>
                <Link href="/products" className={BTN_SECONDARY}>
                  Cancel
                </Link>
              </div>
            </div>

            {/* Right Sidebar: Live Margin Preview & Media */}
            <div className="space-y-5 lg:col-span-4">
              <div className={CARD_CLASS}>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Live Pricing Economics
                </h4>

                <div className="space-y-3 rounded-xl bg-gray-50 p-4 tabular-nums dark:bg-gray-950/60">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Profit / Unit</span>
                    <span
                      className={`font-bold ${
                        unitProfit >= 0 ? 'text-success-600 dark:text-success-400' : 'text-error-600'
                      }`}
                    >
                      {formatCurrency(unitProfit, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Gross Margin</span>
                    <span className="font-bold text-gray-900 dark:text-white">{margin}%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Markup on Cost</span>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">{markup}%</span>
                  </div>
                </div>

                <div className="mt-4">
                  <ToggleSwitch
                    checked={data.is_active}
                    onChange={(val) => setData('is_active', val)}
                    label="Active in POS"
                    description="Sellable at branch registers"
                  />
                </div>
              </div>

              <div className={CARD_CLASS}>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Product Image
                </h4>
                <div className="mb-3 flex items-center gap-3">
                  <ProductThumb name={data.name || 'New'} image={product?.image} size="lg" />
                  <p className="text-xs text-gray-500">
                    Upload JPG/PNG (max 2MB). Monogram badge shows automatically when no image is set.
                  </p>
                </div>
                <input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setData('image', e.target.files[0])}
                  className="block w-full rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-500 file:px-3 file:py-1.5 file:font-semibold file:text-white dark:border-gray-700 dark:text-gray-300"
                />
              </div>

              {isEdit && stores.length > 0 && (
                <div className={CARD_CLASS}>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Branch Stock Snapshot
                    </h4>
                    <Link href="/inventory" className="text-xs font-semibold text-brand-600 hover:underline">
                      Adjust →
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {initialStocks.map((st) => (
                      <div
                        key={st.store_id}
                        className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-xs dark:bg-gray-950/50"
                      >
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          <span className="font-mono font-bold text-gray-900 dark:text-white">{st.store_code}</span> ·{' '}
                          {st.store_name}
                        </span>
                        <span className="font-bold tabular-nums text-gray-900 dark:text-white">
                          {st.quantity} {data.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
