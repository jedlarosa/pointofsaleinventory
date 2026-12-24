import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  CARD_CLASS,
  ROLE_LABELS,
  formatCurrency,
  formatDateTime,
  roleBadgeClass,
  statusBadgeClass,
} from '../../lib/format';

export default function StoreShow({ store, stats, inventory, recentSales, assignableEmployees, canEdit, canDelete }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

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

  const deleteStore = () => {
    if (confirm(`Delete store "${store.name}"?`)) {
      router.delete(`/stores/${store.id}`);
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title={`${store.name} (${store.code})`} />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <Breadcrumb pageName={store.name} />
          <FlashMessage message={flash?.success} error={flash?.error} />

          {/* Header Summary Card */}
          <div className={CARD_CLASS}>
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                    {store.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                      store.is_active ? 'active' : 'inactive',
                    )}`}
                  >
                    {store.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{store.name}</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{store.address}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {store.phone || 'No phone'} {store.email ? `· ${store.email}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/pos?store_id=${store.id}`}
                  className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Open Store POS
                </Link>
                {canEdit && (
                  <Link
                    href={`/stores/${store.id}/edit`}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                  >
                    Edit Store
                  </Link>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={deleteStore}
                    className="rounded-lg border border-error-500 px-4 py-2 text-sm font-medium text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-5">
              {[
                { label: 'Total Sales', value: formatCurrency(stats.total_sales, currency) },
                { label: "Today's Sales", value: formatCurrency(stats.today_sales, currency) },
                { label: 'Completed Txns', value: stats.transaction_count.toLocaleString() },
                { label: 'Stock Units', value: stats.total_units.toLocaleString() },
                { label: 'Low-Stock Items', value: stats.low_stock_count.toLocaleString(), danger: stats.low_stock_count > 0 },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/50"
                >
                  <p className="text-xs text-gray-500 dark:text-gray-400">{stat.label}</p>
                  <p
                    className={`mt-1 text-lg font-bold ${
                      stat.danger ? 'text-error-600 dark:text-error-400' : 'text-gray-900 dark:text-white'
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Store Inventory */}
            <div className={`${CARD_CLASS} xl:col-span-8`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Store Inventory</h3>
                <Link
                  href={`/inventory?store_id=${store.id}`}
                  className="text-sm font-medium text-brand-500 hover:text-brand-600"
                >
                  Adjust Stock →
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                      <th className="py-3 pr-4">Product</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3 text-right">Price</th>
                      <th className="px-3 py-3 text-right">Stock</th>
                      <th className="pl-3 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                    {inventory.data.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-gray-500">
                          No stock records for this branch yet.
                        </td>
                      </tr>
                    )}
                    {inventory.data.map((row) => {
                      const threshold = row.reorder_level ?? row.product?.low_stock_threshold ?? 10;
                      const isLow = row.quantity <= threshold;

                      return (
                        <tr key={row.id}>
                          <td className="py-3 pr-4 font-medium text-gray-800 dark:text-white/90">
                            {row.product?.name}
                          </td>
                          <td className="px-3 py-3 text-gray-500 dark:text-gray-400">{row.product?.sku}</td>
                          <td className="px-3 py-3 text-right text-gray-700 dark:text-gray-300">
                            {formatCurrency(row.product?.selling_price, currency)}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-gray-900 dark:text-white">
                            {row.quantity} {row.product?.unit}
                          </td>
                          <td className="pl-3 py-3 text-right">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                isLow
                                  ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400'
                                  : 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400'
                              }`}
                            >
                              {isLow ? 'Low Stock' : 'Healthy'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination links={inventory.links} />
            </div>

            {/* Assigned Staff */}
            <div className={`${CARD_CLASS} xl:col-span-4`}>
              <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Assigned Employees</h3>

              <form onSubmit={syncEmployees} className="space-y-3">
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {assignableEmployees.map((emp) => (
                    <label
                      key={emp.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 p-2.5 text-sm dark:border-gray-800"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={data.user_ids.includes(emp.id)}
                          onChange={() => toggleEmployee(emp.id)}
                          className="h-4 w-4 rounded border-gray-300 text-brand-500"
                        />
                        <div>
                          <p className="font-medium text-gray-800 dark:text-white/90">{emp.name}</p>
                          <p className="text-xs text-gray-500">@{emp.username}</p>
                        </div>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${roleBadgeClass(emp.role)}`}>
                        {ROLE_LABELS[emp.role] ?? emp.role}
                      </span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  Save Staff Assignment
                </button>
              </form>
            </div>
          </div>

          {/* Recent Store Sales */}
          <div className={CARD_CLASS}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Recent Branch Sales</h3>
              <Link
                href={`/sales?store_id=${store.id}`}
                className="text-sm font-medium text-brand-500 hover:text-brand-600"
              >
                View All Sales →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                    <th className="py-3 pr-4">Transaction #</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Cashier</th>
                    <th className="px-3 py-3">Payment</th>
                    <th className="px-3 py-3 text-right">Total</th>
                    <th className="pl-3 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                  {recentSales.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-gray-500">
                        No transactions yet.
                      </td>
                    </tr>
                  )}
                  {recentSales.map((sale) => (
                    <tr key={sale.id}>
                      <td className="py-3 pr-4 font-medium text-brand-600 dark:text-brand-400">
                        <Link href={`/sales/${sale.id}`}>{sale.transaction_number}</Link>
                      </td>
                      <td className="px-3 py-3 text-gray-600 dark:text-gray-300">{formatDateTime(sale.sold_at)}</td>
                      <td className="px-3 py-3 text-gray-700 dark:text-gray-300">{sale.user?.name}</td>
                      <td className="px-3 py-3 text-gray-600 dark:text-gray-300">
                        {sale.payments?.map((p) => p.payment_method?.name).join(', ')}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(sale.total_amount, currency)}
                      </td>
                      <td className="pl-3 py-3 text-right">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusBadgeClass(sale.status)}`}>
                          {sale.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
