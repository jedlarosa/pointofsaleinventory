import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '../../lib/format';

export default function ProductTaxonomy({ categories, brands }) {
  const { flash } = usePage().props;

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
          <Breadcrumb pageName="Categories & Brands" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Categories */}
            <div className={CARD_CLASS}>
              <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Categories</h3>

              <form onSubmit={submitCategory} className="mb-6 space-y-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-900/50">
                <div>
                  <label className={LABEL_CLASS}>New Category Name *</label>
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
                    placeholder="Optional short description"
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="submit"
                  disabled={catForm.processing}
                  className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Add Category
                </button>
              </form>

              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {categories.map((cat) => (
                  <div key={cat.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white/90">{cat.name}</p>
                      <p className="text-xs text-gray-500">
                        {cat.products_count} products {cat.description ? `· ${cat.description}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => confirm(`Delete category "${cat.name}"?`) && router.delete(`/categories/${cat.id}`)}
                      className="rounded-lg border border-error-400 px-2.5 py-1 text-xs font-medium text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Brands */}
            <div className={CARD_CLASS}>
              <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Brands</h3>

              <form onSubmit={submitBrand} className="mb-6 space-y-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-900/50">
                <div>
                  <label className={LABEL_CLASS}>New Brand Name *</label>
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
                    placeholder="Optional short description"
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="submit"
                  disabled={brandForm.processing}
                  className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Add Brand
                </button>
              </form>

              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {brands.map((brand) => (
                  <div key={brand.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white/90">{brand.name}</p>
                      <p className="text-xs text-gray-500">{brand.products_count} products</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => confirm(`Delete brand "${brand.name}"?`) && router.delete(`/brands/${brand.id}`)}
                      className="rounded-lg border border-error-400 px-2.5 py-1 text-xs font-medium text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
