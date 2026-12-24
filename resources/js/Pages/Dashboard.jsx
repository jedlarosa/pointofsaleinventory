import { useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../Layouts/AuthenticatedLayout';
import ApexChart from '../Components/ApexChart';
import { IconBox, IconLayers, IconPos, IconReceipt, IconStore } from '../Components/Icons';
import {
  CARD_CLASS,
  SELECT_CLASS,
  formatCurrency,
  formatDateTime,
  statusBadgeClass,
} from '../lib/format';

export default function Dashboard({
  stores,
  selectedStoreId,
  metrics,
  salesTrend,
  salesByStore,
  lowStockItems,
  recentTransactions,
}) {
  const { auth, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';
  const role = auth?.user?.role ?? '';
  const canSeeInventory = ['admin', 'manager', 'inventory_staff'].includes(role);
  const canUsePos = ['admin', 'manager', 'cashier'].includes(role);

  const handleStoreFilter = (value) => {
    router.get('/dashboard', { store_id: value }, { preserveState: true, replace: true });
  };

  const chartOptions = useMemo(
    () => ({
      series: [
        {
          name: `Sales (${currency})`,
          data: salesTrend?.totals ?? [],
        },
      ],
      colors: ['#465fff'],
      chart: {
        fontFamily: 'Outfit, sans-serif',
        type: 'bar',
        height: 240,
        toolbar: { show: false },
      },
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '42%',
          borderRadius: 6,
          borderRadiusApplication: 'end',
        },
      },
      dataLabels: { enabled: false },
      stroke: { show: true, width: 3, colors: ['transparent'] },
      xaxis: {
        categories: salesTrend?.labels ?? [],
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        labels: {
          formatter: (val) => `${currency}${Number(val).toLocaleString()}`,
        },
      },
      grid: { yaxis: { lines: { show: true } } },
      tooltip: {
        y: {
          formatter: (val) => formatCurrency(val, currency),
        },
      },
    }),
    [salesTrend, currency],
  );

  const maxStoreSales = Math.max(1, ...salesByStore.map((s) => Number(s.total_sales || 0)));

  return (
    <AuthenticatedLayout>
      <Head title="Dashboard" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          {/* Top Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {settings?.business_name || 'Multi-Store POS'} Overview
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Real-time sales, branch performance, and inventory alerts ({settings?.timezone || 'Asia/Manila'}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {stores.length > 1 && (
                <select
                  aria-label="Filter dashboard by store"
                  value={selectedStoreId}
                  onChange={(e) => handleStoreFilter(e.target.value)}
                  className={`${SELECT_CLASS} sm:w-56`}
                >
                  <option value="">All Accessible Stores</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              )}

              {canUsePos && (
                <Link
                  href="/pos"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
                >
                  <IconPos className="h-4 w-4" />
                  New Sale
                </Link>
              )}
            </div>
          </div>

          {/* 5 Required KPI Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className={CARD_CLASS}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <IconReceipt />
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500 dark:text-gray-400">Total Sales</p>
              <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(metrics.total_sales, currency)}
              </h3>
            </div>

            <div className={CARD_CLASS}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400">
                <IconPos />
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500 dark:text-gray-400">Today&apos;s Sales</p>
              <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(metrics.today_sales, currency)}
              </h3>
              <p className="mt-1 text-xs text-gray-500">{metrics.today_transactions} txn(s) today</p>
            </div>

            <div className={CARD_CLASS}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15 dark:text-blue-light-400">
                <IconBox />
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500 dark:text-gray-400">Total Products</p>
              <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {Number(metrics.total_products).toLocaleString()}
              </h3>
            </div>

            <div className={CARD_CLASS}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400">
                <IconLayers />
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500 dark:text-gray-400">Low-Stock Products</p>
              <h3
                className={`mt-1 text-xl font-bold ${
                  metrics.low_stock_count > 0 ? 'text-error-600 dark:text-error-400' : 'text-gray-900 dark:text-white'
                }`}
              >
                {Number(metrics.low_stock_count).toLocaleString()}
              </h3>
              {canSeeInventory && (
                <Link href="/inventory?low_stock=1" className="mt-1 inline-block text-xs text-brand-500 hover:underline">
                  View alerts →
                </Link>
              )}
            </div>

            <div className={CARD_CLASS}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-400">
                <IconStore />
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500 dark:text-gray-400">Total Stores</p>
              <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {Number(metrics.total_stores).toLocaleString()}
              </h3>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Last 7 Days Sales</h3>
                  <p className="text-xs text-gray-500">Completed POS revenue in PHP ({currency})</p>
                </div>
                {['admin', 'manager'].includes(role) && (
                  <Link href="/reports" className="text-sm font-medium text-brand-500 hover:underline">
                    Full Reports →
                  </Link>
                )}
              </div>

              <ApexChart id="dashboardSalesChart" options={chartOptions} />
            </div>

            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <h3 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">Sales by Store Branch</h3>
              <p className="mb-5 text-xs text-gray-500">Cumulative completed sales per branch</p>

              <div className="space-y-4">
                {salesByStore.map((store) => {
                  const pct = Math.round((Number(store.total_sales || 0) / maxStoreSales) * 100);

                  return (
                    <div key={store.id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <div>
                          <span className="font-semibold text-gray-800 dark:text-white">{store.name}</span>
                          <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500 dark:bg-gray-800">
                            {store.code}
                          </span>
                        </div>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {formatCurrency(store.total_sales, currency)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Today: {formatCurrency(store.today_sales, currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Transactions & Low-Stock Alerts */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Recent Transactions</h3>
                {canUsePos && (
                  <Link href="/sales" className="text-sm font-medium text-brand-500 hover:underline">
                    See all →
                  </Link>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-2.5 pr-3">Receipt #</th>
                      <th className="px-3 py-2.5">Branch</th>
                      <th className="px-3 py-2.5">Date</th>
                      <th className="px-3 py-2.5">Payment</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                      <th className="pl-3 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                    {recentTransactions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-gray-500">
                          No sales transactions yet.
                        </td>
                      </tr>
                    )}

                    {recentTransactions.map((sale) => (
                      <tr key={sale.id}>
                        <td className="whitespace-nowrap py-3 pr-3 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                          {canUsePos ? (
                            <Link href={`/sales/${sale.id}`}>{sale.transaction_number}</Link>
                          ) : (
                            sale.transaction_number
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-600 dark:text-gray-300">{sale.store?.code}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-gray-500">
                          {formatDateTime(sale.sold_at)}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-600 dark:text-gray-300">
                          {sale.payments?.map((p) => p.payment_method?.name).join(', ')}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(sale.total_amount, currency)}
                        </td>
                        <td className="pl-3 py-3 text-right">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusBadgeClass(
                              sale.status,
                            )}`}
                          >
                            {sale.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Low-Stock Alerts</h3>
                {canSeeInventory && (
                  <Link href="/inventory?low_stock=1" className="text-sm font-medium text-brand-500 hover:underline">
                    Manage →
                  </Link>
                )}
              </div>

              <div className="space-y-3">
                {lowStockItems.length === 0 ? (
                  <p className="py-6 text-center text-sm text-success-600">All branch inventories are healthy!</p>
                ) : (
                  lowStockItems.map((item) => {
                    const threshold = item.reorder_level ?? item.product?.low_stock_threshold ?? 10;

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-error-200/70 bg-error-50/40 px-3.5 py-2.5 dark:border-error-500/20 dark:bg-error-500/10"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {item.product?.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.store?.code} · {item.product?.sku}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold text-error-600 dark:text-error-400">
                            {item.quantity} {item.product?.unit}
                          </p>
                          <p className="text-[11px] text-gray-500">Min: {threshold}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
