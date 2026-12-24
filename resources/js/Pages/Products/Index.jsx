import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  ConfirmModal,
  EmptyState,
  PageHeader,
  ProductThumb,
  StatusBadge,
} from '../../Components/UI';
import { IconBox, IconEdit, IconFilter, IconPlus, IconTag, IconTrash } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
  marginPercent,
} from '../../lib/format';

export default function ProductsIndex({ products, categories, brands, filters }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [search, setSearch] = useState(filters?.search ?? '');
  const [categoryId, setCategoryId] = useState(filters?.category_id ?? '');
  const [brandId, setBrandId] = useState(filters?.brand_id ?? '');
  const [status, setStatus] = useState(filters?.status ?? '');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const applyFilters = (event) => {
    event?.preventDefault();
    router.get(
      '/products',
      { search, category_id: categoryId, brand_id: brandId, status },
      { preserveState: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout>
      <Head title="Products" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Product Catalog"
            subtitle="Manage SKUs, barcodes, PHP pricing, profit margins, and branch stock visibility."
            breadcrumb="Products"
            actions={
              <>
                <Link href="/catalog/taxonomy" className={BTN_SECONDARY}>
                  <IconTag className="h-4 w-4" />
                  Categories &amp; Brands
                </Link>
                <Link href="/products/create" className={BTN_PRIMARY}>
                  <IconPlus className="h-4 w-4" />
                  Add Product
                </Link>
              </>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <form onSubmit={applyFilters} className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product name, SKU, or barcode..."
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
                <button type="submit" className={`${BTN_PRIMARY} w-full px-3`}>
                  <IconFilter className="h-4 w-4" />
                </button>
              </div>
            </form>

            <div className={TABLE_WRAP_CLASS}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>Product</th>
                      <th className={TH_CLASS}>SKU / Barcode</th>
                      <th className={TH_CLASS}>Category &amp; Brand</th>
                      <th className={`${TH_CLASS} text-right`}>Pricing &amp; Margin</th>
                      <th className={TH_CLASS}>Branch Stock</th>
                      <th className={TH_CLASS}>Status</th>
                      <th className={`${TH_CLASS} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                    {products.data.length === 0 ? (
                      <tr>
                        <td colSpan={7}>
                          <EmptyState
                            icon={<IconBox className="h-5 w-5" />}
                            title="No products match your filters"
                            description="Add products or clear active filters to view your full catalog."
                            action={
                              <Link href="/products/create" className={BTN_PRIMARY}>
                                <IconPlus className="h-4 w-4" />
                                Add Product
                              </Link>
                            }
                          />
                        </td>
                      </tr>
                    ) : (
                      products.data.map((product) => {
                        const margin = marginPercent(product.purchase_price, product.selling_price);

                        return (
                          <tr key={product.id} className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <ProductThumb name={product.name} image={product.image} />
                                <div>
                                  <p className="font-semibold text-gray-900 dark:text-white">{product.name}</p>
                                  <p className="text-xs text-gray-400">Unit: {product.unit}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono">
                              <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">{product.sku}</p>
                              <p className="text-[11px] text-gray-400">{product.barcode || 'No barcode'}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-gray-700 dark:text-gray-300">
                                {product.category?.name || 'Uncategorized'}
                              </p>
                              <p className="text-xs text-gray-400">{product.brand?.name || 'Generic'}</p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums">
                              <p className="font-bold text-gray-900 dark:text-white">
                                {formatCurrency(product.selling_price, currency)}
                              </p>
                              <p className="mt-0.5 text-[11px] text-gray-500">
                                Cost {formatCurrency(product.purchase_price, currency)} ·{' '}
                                <span
                                  className={`font-semibold ${
                                    margin >= 20
                                      ? 'text-success-600 dark:text-success-400'
                                      : 'text-warning-600 dark:text-warning-400'
                                  }`}
                                >
                                  {margin}%
                                </span>
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-xs font-bold text-gray-900 tabular-nums dark:text-white">
                                {product.total_stock ?? 0} {product.unit} total
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {product.inventories?.map((inv) => {
                                  const isLow = inv.quantity <= (inv.reorder_level ?? product.low_stock_threshold);

                                  return (
                                    <span
                                      key={inv.id}
                                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                                        isLow
                                          ? 'bg-error-50 text-error-700 dark:bg-error-500/15 dark:text-error-400'
                                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                      }`}
                                    >
                                      {inv.store?.code}:{inv.quantity}
                                    </span>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={product.is_active ? 'active' : 'inactive'} />
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Link
                                  href={`/products/${product.id}/edit`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                >
                                  <IconEdit className="h-3.5 w-3.5" />
                                  Edit
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(product)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-error-200 px-2.5 py-1.5 text-xs font-semibold text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400 dark:hover:bg-error-500/10"
                                >
                                  <IconTrash className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={products.links} />
          </div>
        </div>
      </main>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.sku})? Products with sales or purchase history cannot be deleted.`}
        confirmLabel="Delete Product"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          router.delete(`/products/${target.id}`);
        }}
      />
    </AuthenticatedLayout>
  );
}
