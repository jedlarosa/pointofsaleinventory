import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, INPUT_CLASS, SELECT_CLASS, formatCurrency, statusBadgeClass } from '../../lib/format';

export default function ProductsIndex({ products, categories, brands, filters }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [search, setSearch] = useState(filters?.search ?? '');
  const [categoryId, setCategoryId] = useState(filters?.category_id ?? '');
  const [brandId, setBrandId] = useState(filters?.brand_id ?? '');
  const [status, setStatus] = useState(filters?.status ?? '');

  const applyFilters = (event) => {
    event?.preventDefault();
    router.get(
      '/products',
      { search, category_id: categoryId, brand_id: brandId, status },
      { preserveState: true, replace: true },
    );
  };

  const destroyProduct = (product) => {
    if (confirm(`Delete product "${product.name}"?`)) {
      router.delete(`/products/${product.id}`);
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title="Products" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Products" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Product Catalog</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Manage SKUs, barcodes, pricing (PHP), images, and branch stock levels.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/catalog/taxonomy"
                  className="inline-flex h-11 items-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/[0.03]"
                >
                  Categories &amp; Brands
                </Link>
                <Link
                  href="/products/create"
                  className="inline-flex h-11 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
                >
                  + Add Product
                </Link>
              </div>
            </div>

            {/* Filter Bar */}
            <form onSubmit={applyFilters} className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, SKU, or barcode..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-3">
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Brands</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="md:col-span-1">
                <button
                  type="submit"
                  className="h-11 w-full rounded-lg bg-gray-900 text-sm font-medium text-white hover:bg-gray-800 dark:bg-brand-500 dark:hover:bg-brand-600"
                >
                  Go
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr>
                      {['Product', 'SKU / Barcode', 'Category / Brand', 'Cost', 'Price', 'Stock (Branches)', 'Status'].map(
                        (head) => (
                          <th
                            key={head}
                            className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                          >
                            {head}
                          </th>
                        ),
                      )}
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                    {products.data.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                          No products match your filter.
                        </td>
                      </tr>
                    )}

                    {products.data.map((product) => (
                      <tr key={product.id}>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {product.image ? (
                              <img
                                src={`/storage/${product.image}`}
                                alt={product.name}
                                className="h-11 w-11 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                {product.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-gray-800 dark:text-white/90">{product.name}</p>
                              <p className="text-xs text-gray-500">Unit: {product.unit}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">{product.sku}</p>
                          <p className="font-mono text-xs text-gray-500">{product.barcode || '—'}</p>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">
                          <p>{product.category?.name || 'Uncategorized'}</p>
                          <p className="text-xs text-gray-400">{product.brand?.name || 'No brand'}</p>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">
                          {formatCurrency(product.purchase_price, currency)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(product.selling_price, currency)}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {product.total_stock ?? 0} {product.unit}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {product.inventories?.map((inv) => (
                              <span
                                key={inv.id}
                                className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                                  inv.quantity <= (inv.reorder_level ?? product.low_stock_threshold)
                                    ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400'
                                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                                }`}
                              >
                                {inv.store?.code}: {inv.quantity}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                              product.is_active ? 'active' : 'inactive',
                            )}`}
                          >
                            {product.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/products/${product.id}/edit`}
                              className="rounded-lg border border-brand-500 px-3 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => destroyProduct(product)}
                              className="rounded-lg border border-error-500 px-3 py-1.5 text-xs font-medium text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={products.links} />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
