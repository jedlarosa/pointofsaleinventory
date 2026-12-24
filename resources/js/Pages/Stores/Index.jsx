import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, INPUT_CLASS, formatCurrency, statusBadgeClass } from '../../lib/format';

export default function StoresIndex({ stores, filters, canCreate }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const [search, setSearch] = useState(filters?.search ?? '');

  const handleSearch = (event) => {
    event.preventDefault();
    router.get('/stores', { search }, { preserveState: true, replace: true });
  };

  return (
    <AuthenticatedLayout>
      <Head title="Stores" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Stores" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Store Branches</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Manage store branches, assigned staff, per-store stock, and sales.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <form onSubmit={handleSearch} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search branch or code..."
                    className={`${INPUT_CLASS} sm:w-56`}
                  />
                  <button
                    type="submit"
                    className="h-11 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/[0.03]"
                  >
                    Filter
                  </button>
                </form>

                {canCreate && (
                  <Link
                    href="/stores/create"
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
                  >
                    + Add Store
                  </Link>
                )}
              </div>
            </div>

            {stores.data.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                No stores found.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {stores.data.map((store) => (
                  <div
                    key={store.id}
                    className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-brand-300 dark:border-gray-800 dark:bg-gray-900/40 dark:hover:border-brand-700"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded-md bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {store.code}
                          </span>
                          <h4 className="mt-2 text-base font-semibold text-gray-900 dark:text-white">
                            {store.name}
                          </h4>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                            store.is_active ? 'active' : 'inactive',
                          )}`}
                        >
                          {store.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{store.address}</p>
                      {store.phone && (
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Tel: {store.phone}</p>
                      )}

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-gray-50 p-3 text-center dark:bg-gray-800/60">
                        <div>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">Sales</p>
                          <p className="mt-0.5 text-xs font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(store.total_sales_amount ?? 0, currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">Units</p>
                          <p className="mt-0.5 text-xs font-semibold text-gray-900 dark:text-white">
                            {Number(store.total_stock_units ?? 0).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">Staff</p>
                          <p className="mt-0.5 text-xs font-semibold text-gray-900 dark:text-white">
                            {store.users_count ?? 0}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                      <Link
                        href={`/stores/${store.id}`}
                        className="flex-1 rounded-lg bg-brand-50 px-3 py-2 text-center text-xs font-semibold text-brand-600 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-400"
                      >
                        View Store &amp; Stock
                      </Link>
                      <Link
                        href={`/stores/${store.id}/edit`}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/[0.03]"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Pagination links={stores.links} />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
