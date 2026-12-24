import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SELECT_CLASS } from '../../lib/format';

export default function ProductForm({ product, categories, brands, stores, storeStocks }) {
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
        <div className="mx-auto max-w-4xl p-4 md:p-6">
          <Breadcrumb pageName={isEdit ? 'Edit Product' : 'Create Product'} />

          <div className={CARD_CLASS}>
            <h3 className="mb-6 text-lg font-semibold text-gray-800 dark:text-white/90">
              {isEdit ? `Edit Product: ${product.name}` : 'Add New Product'}
            </h3>

            {Object.keys(errors).length > 0 && (
              <div className="mb-5 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
                <ul className="list-disc space-y-1 pl-5">
                  {Object.values(errors).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={submit} className="space-y-5">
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
                    className={INPUT_CLASS}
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
                    placeholder="Scan or type barcode"
                    className={INPUT_CLASS}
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
                    <option value="">Select category</option>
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
                    <option value="">Select brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="purchase_price" className={LABEL_CLASS}>
                    Purchase / Cost Price (PHP) *
                  </label>
                  <input
                    id="purchase_price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={data.purchase_price}
                    onChange={(e) => setData('purchase_price', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="selling_price" className={LABEL_CLASS}>
                    Selling Price (PHP) *
                  </label>
                  <input
                    id="selling_price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={data.selling_price}
                    onChange={(e) => setData('selling_price', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="low_stock_threshold" className={LABEL_CLASS}>
                    Low-Stock Alert Threshold *
                  </label>
                  <input
                    id="low_stock_threshold"
                    type="number"
                    min="0"
                    required
                    value={data.low_stock_threshold}
                    onChange={(e) => setData('low_stock_threshold', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="unit" className={LABEL_CLASS}>
                    Unit *
                  </label>
                  <input
                    id="unit"
                    type="text"
                    required
                    value={data.unit}
                    onChange={(e) => setData('unit', e.target.value)}
                    placeholder="pcs, pack, bottle, box, sack"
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
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="image" className={LABEL_CLASS}>
                    Product Image
                  </label>
                  {isEdit && product?.image && (
                    <img
                      src={`/storage/${product.image}`}
                      alt={product.name}
                      className="mb-3 h-20 w-20 rounded-xl object-cover"
                    />
                  )}
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setData('image', e.target.files[0])}
                    className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand-500 file:px-3 file:py-1.5 file:text-white dark:border-gray-700 dark:text-gray-300"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={data.is_active}
                  onChange={(e) => setData('is_active', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-500"
                />
                Product is active and sellable in POS
              </label>

              {!isEdit && stores.length > 0 && (
                <div className="border-t border-gray-200 pt-5 dark:border-gray-800">
                  <p className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">
                    Initial Opening Stock per Store (Optional)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {initialStocks.map((st) => {
                      const current = data.initial_stocks.find((i) => i.store_id === st.store_id)?.quantity ?? 0;

                      return (
                        <div key={st.store_id} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                          <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                            {st.store_code} · {st.store_name}
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={current}
                            onChange={(e) => updateInitialStock(st.store_id, e.target.value)}
                            className={INPUT_CLASS}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {isEdit && stores.length > 0 && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/40">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white/90">Current Stock by Branch</p>
                    <Link href="/inventory" className="text-xs font-medium text-brand-500 hover:underline">
                      Adjust in Inventory →
                    </Link>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {initialStocks.map((st) => (
                      <span
                        key={st.store_id}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-theme-xs dark:bg-gray-800 dark:text-gray-200"
                      >
                        {st.store_code}: <strong>{st.quantity}</strong> {data.unit}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={processing}
                  className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {processing ? 'Saving...' : isEdit ? 'Update Product' : 'Save Product'}
                </button>
                <Link
                  href="/products"
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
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
