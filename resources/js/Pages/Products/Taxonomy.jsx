import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { ConfirmModal, EmptyState, PageHeader } from '../../Components/UI';
import { IconPlus, IconTag, IconTrash } from '../../Components/Icons';
import { BTN_PRIMARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '../../lib/format';

export default function ProductTaxonomy({ categories, brands }) {
  const { flash } = usePage().props;
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const catForm = useForm({ name: '', description: '' });
  const brandForm = useForm({ name: '', description: '' });

  const submitCategory = (e) => {
    e.preventDefault();
    catForm.post('/categories', {
      preserveScroll: true,
      onSuccess: () => catForm.reset(),
    });
  };

  const submitBrand = (e) => {
    e.preventDefault();
    brandForm.post('/brands', {
      preserveScroll: true,
      onSuccess: () => brandForm.reset(),
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title="Categories & Brands" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Categories & Brands"
            subtitle="Organize your product catalog for rapid POS category filtering and reporting."
            breadcrumb={[
              { label: 'Products', href: '/products' },
              { label: 'Categories & Brands' },
            ]}
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Categories */}
            <div className={CARD_CLASS}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Categories</h3>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {categories.length}
                </span>
              </div>

              <form onSubmit={submitCategory} className="mb-6 space-y-3 rounded-2xl border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/50">
                <div>
                  <label className={LABEL_CLASS}>Category Name *</label>
                  <input
                    type="text"
                    required
                    value={catForm.data.name}
                    onChange={(e) => catForm.setData('name', e.target.value)}
                    placeholder="e.g., Dairy & Frozen"
                    className={INPUT_CLASS}
                  />
                  {catForm.errors.name && <p className="mt-1 text-xs text-error-600">{catForm.errors.name}</p>}
                </div>
                <div>
                  <label className={LABEL_CLASS}>Description</label>
                  <input
                    type="text"
                    value={catForm.data.description}
                    onChange={(e) => catForm.setData('description', e.target.value)}
                    placeholder="Optional short note"
                    className={INPUT_CLASS}
                  />
                </div>
                <button type="submit" disabled={catForm.processing} className={BTN_PRIMARY}>
                  <IconPlus className="h-4 w-4" />
                  Add Category
                </button>
              </form>

              {categories.length === 0 ? (
                <EmptyState icon={<IconTag className="h-5 w-5" />} title="No categories yet" />
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {categories.map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{cat.name}</p>
                        <p className="text-xs text-gray-500">
                          <span className="font-semibold text-gray-700 dark:text-gray-300">{cat.products_count}</span>{' '}
                          product(s){cat.description ? ` · ${cat.description}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirm({
                            title: 'Delete Category',
                            message: `Remove category "${cat.name}"? Linked products will become uncategorized.`,
                            url: `/categories/${cat.id}`,
                          })
                        }
                        className="rounded-lg border border-error-200 p-2 text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400 dark:hover:bg-error-500/10"
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Brands */}
            <div className={CARD_CLASS}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Brands</h3>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  {brands.length}
                </span>
              </div>

              <form onSubmit={submitBrand} className="mb-6 space-y-3 rounded-2xl border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/50">
                <div>
                  <label className={LABEL_CLASS}>Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={brandForm.data.name}
                    onChange={(e) => brandForm.setData('name', e.target.value)}
                    placeholder="e.g., Alaska"
                    className={INPUT_CLASS}
                  />
                  {brandForm.errors.name && <p className="mt-1 text-xs text-error-600">{brandForm.errors.name}</p>}
                </div>
                <div>
                  <label className={LABEL_CLASS}>Description</label>
                  <input
                    type="text"
                    value={brandForm.data.description}
                    onChange={(e) => brandForm.setData('description', e.target.value)}
                    placeholder="Optional short note"
                    className={INPUT_CLASS}
                  />
                </div>
                <button type="submit" disabled={brandForm.processing} className={BTN_PRIMARY}>
                  <IconPlus className="h-4 w-4" />
                  Add Brand
                </button>
              </form>

              {brands.length === 0 ? (
                <EmptyState icon={<IconTag className="h-5 w-5" />} title="No brands yet" />
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {brands.map((brand) => (
                    <div key={brand.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{brand.name}</p>
                        <p className="text-xs text-gray-500">
                          <span className="font-semibold text-gray-700 dark:text-gray-300">{brand.products_count}</span>{' '}
                          product(s)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirm({
                            title: 'Delete Brand',
                            message: `Remove brand "${brand.name}"? Linked products will keep their data without a brand.`,
                            url: `/brands/${brand.id}`,
                          })
                        }
                        className="rounded-lg border border-error-200 p-2 text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400 dark:hover:bg-error-500/10"
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={Boolean(deleteConfirm)}
        title={deleteConfirm?.title ?? 'Confirm Delete'}
        message={deleteConfirm?.message ?? ''}
        confirmLabel="Delete"
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={() => {
          const targetUrl = deleteConfirm.url;
          setDeleteConfirm(null);
          router.delete(targetUrl, { preserveScroll: true });
        }}
      />
    </AuthenticatedLayout>
  );
}
