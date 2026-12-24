import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { EmptyState, PageHeader, StatusBadge } from '../../Components/UI';
import { IconArrowRight, IconEdit, IconPlus, IconSearch, IconStore } from '../../Components/Icons';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, formatCurrency } from '../../lib/format';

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
      <Head title="Store Branches" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Store Branches"
            subtitle="Manage retail locations, branch staff rosters, independent inventory, and per-store revenue."
            breadcrumb="Store Branches"
            actions={
              canCreate && (
                <Link href="/stores/create" className={BTN_PRIMARY}>
                  <IconPlus className="h-4 w-4" />
                  Add Store Branch
                </Link>
              )
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <form onSubmit={handleSearch} className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                  <IconSearch className="h-4 w-4 fill-current" />
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search branch name, code, or address..."
                  className={`${INPUT_CLASS} pl-10`}
                />
              </div>
              <button type="submit" className={BTN_SECONDARY}>
                Search Branches
              </button>
            </form>

            {stores.data.length === 0 ? (
              <EmptyState
                icon={<IconStore className="h-5 w-5" />}
                title="No store branches found"
                description="Create your first branch location to start tracking inventory and POS sales."
                action={
                  canCreate && (
                    <Link href="/stores/create" className={BTN_PRIMARY}>
                      <IconPlus className="h-4 w-4" />
                      Add Store Branch
                    </Link>
                  )
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {stores.data.map((store) => (
                  <div
                    key={store.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-theme-xs transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-theme-md dark:border-gray-800 dark:bg-gray-900/60 dark:hover:border-brand-700"
                  >
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                            <IconStore className="h-5 w-5" />
                          </div>
                          <div>
                            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                              {store.code}
                            </span>
                            <h4 className="text-base font-bold leading-snug text-gray-900 dark:text-white">
                              {store.name}
                            </h4>
                          </div>
                        </div>
                        <StatusBadge status={store.is_active ? 'active' : 'inactive'} />
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                        {store.address}
                      </p>
                      {store.phone && (
                        <p className="mt-1 font-mono text-[11px] text-gray-400">{store.phone}</p>
                      )}

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-gray-100 bg-gray-50/80 p-3 text-center tabular-nums dark:border-gray-800 dark:bg-gray-950/50">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Revenue</p>
                          <p className="mt-0.5 text-xs font-bold text-gray-900 dark:text-white">
                            {formatCurrency(store.total_sales_amount ?? 0, currency)}
                          </p>
                        </div>
                        <div className="border-x border-gray-200/70 dark:border-gray-800">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">On Hand</p>
                          <p className="mt-0.5 text-xs font-bold text-gray-900 dark:text-white">
                            {Number(store.total_stock_units ?? 0).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Staff</p>
                          <p className="mt-0.5 text-xs font-bold text-gray-900 dark:text-white">
                            {store.users_count ?? 0}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-gray-100 bg-gray-50/50 px-5 py-3 dark:border-gray-800 dark:bg-gray-950/30">
                      <Link
                        href={`/stores/${store.id}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300"
                      >
                        Open Branch
                        <IconArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/stores/${store.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                      >
                        <IconEdit className="h-3.5 w-3.5" />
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
