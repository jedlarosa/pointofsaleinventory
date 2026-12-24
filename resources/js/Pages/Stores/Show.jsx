import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  Avatar,
  ConfirmModal,
  EmptyState,
  PageHeader,
  PaymentBadge,
  StatCard,
  StatusBadge,
  StockLevelBar,
} from '../../Components/UI';
import {
  IconBox,
  IconEdit,
  IconLayers,
  IconPos,
  IconReceipt,
  IconTrash,
} from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  ROLE_LABELS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
  formatDateTime,
  roleBadgeClass,
} from '../../lib/format';

export default function StoreShow({ store, stats, inventory, recentSales, assignableEmployees, canEdit, canDelete }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, setData, post, processing } = useForm({
    user_ids: store.users?.map((u) => u.id) ?? [],
  });

  const toggleEmployee = (id) => {
    setData(
      'user_ids',
      data.user_ids.includes(id) ? data.user_ids.filter((item) => item !== id) : [...data.user_ids, id],
    );
  };

  const syncEmployees = (event) => {
    event.preventDefault();
    post(`/stores/${store.id}/employees`, { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout>
      <Head title={`${store.name} (${store.code})`} />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <PageHeader
            title={store.name}
            subtitle={`${store.code} · ${store.address}${store.phone ? ` · ${store.phone}` : ''}`}
            breadcrumb={[
              { label: 'Store Branches', href: '/stores' },
              { label: store.code },
            ]}
            actions={
              <>
                <Link href={`/pos?store_id=${store.id}`} className={BTN_PRIMARY}>
                  <IconPos className="h-4 w-4" />
                  Launch Branch POS
                </Link>
                {canEdit && (
                  <Link href={`/stores/${store.id}/edit`} className={BTN_SECONDARY}>
                    <IconEdit className="h-4 w-4" />
                    Edit
                  </Link>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex h-10.5 items-center gap-1.5 rounded-xl border border-error-300 bg-error-50 px-3.5 text-sm font-semibold text-error-700 hover:bg-error-100 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300"
                  >
                    <IconTrash className="h-4 w-4" />
                    Delete
                  </button>
                )}
              </>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          {/* Branch KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              icon={<IconReceipt className="h-5 w-5" />}
              label="Total Sales"
              value={formatCurrency(stats.total_sales, currency)}
              meta={`${stats.transaction_count} completed txns`}
              accent="brand"
            />
            <StatCard
              icon={<IconPos className="h-5 w-5" />}
              label="Today's Sales"
              value={formatCurrency(stats.today_sales, currency)}
              meta="Current branch day"
              accent="success"
            />
            <StatCard
              icon={<IconBox className="h-5 w-5" />}
              label="Tracked SKUs"
              value={stats.total_skus.toLocaleString()}
              meta="Products in branch"
              accent="info"
            />
            <StatCard
              icon={<IconLayers className="h-5 w-5" />}
              label="Stock Units"
              value={stats.total_units.toLocaleString()}
              meta="Total pieces on hand"
              accent="warning"
            />
            <StatCard
              icon={<IconLayers className="h-5 w-5" />}
              label="Low-Stock Items"
              value={stats.low_stock_count.toLocaleString()}
              meta={stats.low_stock_count > 0 ? 'Reorder suggested' : 'All healthy'}
              accent={stats.low_stock_count > 0 ? 'error' : 'success'}
              danger={stats.low_stock_count > 0}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Branch Inventory */}
            <div className={`${CARD_CLASS} xl:col-span-8`}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Branch Inventory</h3>
                  <p className="text-xs text-gray-500">Live per-branch quantities sorted by lowest stock first</p>
                </div>
                <Link
                  href={`/inventory?store_id=${store.id}`}
                  className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  Adjust Stock →
                </Link>
              </div>

              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Product</th>
                        <th className={TH_CLASS}>SKU</th>
                        <th className={`${TH_CLASS} text-right`}>Price</th>
                        <th className={TH_CLASS}>Stock Level</th>
                        <th className={`${TH_CLASS} text-right`}>Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {inventory.data.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            <EmptyState
                              icon={<IconLayers className="h-5 w-5" />}
                              title="No stock initialized yet"
                              description="Use Inventory Adjustments or Purchase Orders to add stock to this branch."
                            />
                          </td>
                        </tr>
                      ) : (
                        inventory.data.map((row) => {
                          const threshold = row.reorder_level ?? row.product?.low_stock_threshold ?? 10;
                          const isLow = row.quantity <= threshold;

                          return (
                            <tr key={row.id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                              <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                                {row.product?.name}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.product?.sku}</td>
                              <td className="px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-300">
                                {formatCurrency(row.product?.selling_price, currency)}
                              </td>
                              <td className="px-4 py-3">
                                <StockLevelBar
                                  quantity={row.quantity}
                                  threshold={threshold}
                                  unit={row.product?.unit}
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <StatusBadge status={isLow ? 'low' : 'healthy'} label={isLow ? 'Low Stock' : 'Healthy'} />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <Pagination links={inventory.links} />
            </div>

            {/* Branch Staff Roster */}
            <div className={`${CARD_CLASS} xl:col-span-4`}>
              <div className="mb-4">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Assigned Staff</h3>
                <p className="text-xs text-gray-500">Employees authorized to operate in {store.code}</p>
              </div>

              <form onSubmit={syncEmployees} className="space-y-3">
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {assignableEmployees.map((emp) => {
                    const checked = data.user_ids.includes(emp.id);

                    return (
                      <label
                        key={emp.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-2.5 text-sm transition ${
                          checked
                            ? 'border-brand-400 bg-brand-50/40 dark:border-brand-600 dark:bg-brand-500/10'
                            : 'border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleEmployee(emp.id)}
                            className="h-4 w-4 rounded border-gray-300 text-brand-500"
                          />
                          <Avatar name={emp.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900 dark:text-white">{emp.name}</p>
                            <p className="text-xs text-gray-500">@{emp.username}</p>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleBadgeClass(emp.role)}`}>
                          {ROLE_LABELS[emp.role] ?? emp.role}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <button type="submit" disabled={processing} className={`${BTN_PRIMARY} w-full`}>
                  {processing ? 'Updating...' : 'Save Staff Roster'}
                </button>
              </form>
            </div>
          </div>

          {/* Recent Branch Sales */}
          <div className={CARD_CLASS}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Recent Branch Sales</h3>
                <p className="text-xs text-gray-500">Latest checkout activity processed at {store.name}</p>
              </div>
              <Link
                href={`/sales?store_id=${store.id}`}
                className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                View All Sales →
              </Link>
            </div>

            <div className={TABLE_WRAP_CLASS}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>Receipt #</th>
                      <th className={TH_CLASS}>Date / Time</th>
                      <th className={TH_CLASS}>Cashier</th>
                      <th className={TH_CLASS}>Payment</th>
                      <th className={`${TH_CLASS} text-right`}>Total</th>
                      <th className={`${TH_CLASS} text-right`}>Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                    {recentSales.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <EmptyState
                            icon={<IconReceipt className="h-5 w-5" />}
                            title="No branch sales yet"
                            description="Completed POS checkouts for this store will appear here."
                          />
                        </td>
                      </tr>
                    ) : (
                      recentSales.map((sale) => (
                        <tr key={sale.id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                            <Link href={`/sales/${sale.id}`} className="hover:underline">
                              {sale.transaction_number}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">{formatDateTime(sale.sold_at)}</td>
                          <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300">{sale.user?.name}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {sale.payments?.map((p) => (
                                <PaymentBadge key={p.id} name={p.payment_method?.name} code={p.payment_method?.code} />
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-gray-900 dark:text-white">
                            {formatCurrency(sale.total_amount, currency)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <StatusBadge status={sale.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Store Branch"
        message={`Delete "${store.name}" (${store.code})? Branches with existing sales or purchase records cannot be deleted and should be deactivated instead.`}
        confirmLabel="Delete Store"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          router.delete(`/stores/${store.id}`);
        }}
      />
    </AuthenticatedLayout>
  );
}
