import { useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../Layouts/AuthenticatedLayout';
import ApexChart from '../Components/ApexChart';
import {
  EmptyState,
  PaymentBadge,
  StatCard,
  StatusBadge,
  StockLevelBar,
} from '../Components/UI';
import {
  IconArrowRight,
  IconBox,
  IconCheck,
  IconLayers,
  IconPos,
  IconPrinter,
  IconReceipt,
  IconStore,
} from '../Components/Icons';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  SELECT_CLASS,
  TH_CLASS,
  formatCurrency,
  formatDateTime,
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
  const canSeeReports = ['admin', 'manager'].includes(role);

  const handleStoreFilter = (value) => {
    router.get('/dashboard', { store_id: value }, { preserveState: true, replace: true });
  };

  const chartOptions = useMemo(
    () => ({
      series: [
        {
          name: `Revenue (${currency})`,
          data: salesTrend?.totals ?? [],
        },
      ],
      colors: ['#465FFF'],
      chart: {
        fontFamily: 'Outfit, sans-serif',
        type: 'bar',
        height: 255,
        toolbar: { show: false },
      },
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '44%',
          borderRadius: 7,
          borderRadiusApplication: 'end',
        },
      },
      fill: {
        type: 'gradient',
        gradient: {
          shade: 'light',
          type: 'vertical',
          shadeIntensity: 0.15,
          gradientToColors: ['#7592FF'],
          opacityFrom: 1,
          opacityTo: 0.85,
          stops: [0, 100],
        },
      },
      dataLabels: { enabled: false },
      stroke: { show: false },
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
      grid: { yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
      tooltip: {
        y: {
          formatter: (val) => formatCurrency(val, currency),
        },
      },
    }),
    [salesTrend, currency],
  );

  const rankedStores = useMemo(
    () => [...(salesByStore ?? [])].sort((a, b) => Number(b.total_sales) - Number(a.total_sales)),
    [salesByStore],
  );
  const maxStoreSales = Math.max(1, ...rankedStores.map((s) => Number(s.total_sales || 0)));

  return (
    <AuthenticatedLayout>
      <Head title="Dashboard" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          {/* Executive Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-1.5 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                {settings?.timezone || 'Asia/Manila'} · {settings?.currency_code || 'PHP'}
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Good day, {auth?.user?.name?.split(' ')[0] || 'Team'}
              </h1>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                Here&apos;s the live sales and stock snapshot across {selectedStoreId ? 'your selected branch' : 'your branches'}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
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
                <Link href="/pos" className={BTN_PRIMARY}>
                  <IconPos className="h-4 w-4" />
                  New POS Sale
                </Link>
              )}
            </div>
          </div>

          {/* 5 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              icon={<IconReceipt className="h-5 w-5" />}
              label="Total Sales"
              value={formatCurrency(metrics.total_sales, currency)}
              meta="Completed revenue"
              accent="brand"
            />
            <StatCard
              icon={<IconPos className="h-5 w-5" />}
              label="Today's Sales"
              value={formatCurrency(metrics.today_sales, currency)}
              meta={`${metrics.today_transactions} txn${metrics.today_transactions === 1 ? '' : 's'} today`}
              accent="success"
            />
            <StatCard
              icon={<IconBox className="h-5 w-5" />}
              label="Active Products"
              value={Number(metrics.total_products).toLocaleString()}
              meta="Catalog SKUs"
              accent="info"
              href={canSeeInventory ? '/products' : undefined}
              linkLabel="Catalog →"
            />
            <StatCard
              icon={<IconLayers className="h-5 w-5" />}
              label="Low-Stock Alerts"
              value={Number(metrics.low_stock_count).toLocaleString()}
              meta={metrics.low_stock_count > 0 ? 'At or below reorder' : 'All shelves stocked'}
              accent={metrics.low_stock_count > 0 ? 'error' : 'success'}
              danger={metrics.low_stock_count > 0}
              href={canSeeInventory ? '/inventory?low_stock=1' : undefined}
              linkLabel="Review →"
            />
            <StatCard
              icon={<IconStore className="h-5 w-5" />}
              label="Active Stores"
              value={Number(metrics.total_stores).toLocaleString()}
              meta="Accessible branches"
              accent="warning"
              href={canSeeReports ? '/stores' : undefined}
              linkLabel="Branches →"
            />
          </div>

          {/* Charts & Store Leaderboard */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Last 7 Days Revenue</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Daily completed POS sales in Philippine Peso ({currency})
                  </p>
                </div>
                {canSeeReports && (
                  <Link
                    href="/reports"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-600 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
                  >
                    Full Analytics
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <ApexChart id="dashboardSalesChart" options={chartOptions} />
            </div>

            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Branch Performance</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Cumulative vs today&apos;s completed revenue</p>
                </div>
              </div>

              <div className="space-y-4">
                {rankedStores.map((store, idx) => {
                  const pct = Math.round((Number(store.total_sales || 0) / maxStoreSales) * 100);

                  return (
                    <div
                      key={store.id}
                      className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-gray-900/60"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white font-mono text-[11px] font-bold text-gray-600 shadow-theme-xs dark:bg-gray-800 dark:text-gray-300">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                              {store.name}
                            </p>
                            <p className="font-mono text-[11px] text-gray-500">{store.code}</p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <p className="text-sm font-bold text-gray-900 dark:text-white">
                            {formatCurrency(store.total_sales, currency)}
                          </p>
                          <p className="text-[11px] font-medium text-success-600 dark:text-success-400">
                            Today: {formatCurrency(store.today_sales, currency)}
                          </p>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200/80 dark:bg-gray-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Transactions & Low-Stock Watchlist */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className={`${CARD_CLASS} xl:col-span-7`}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Recent Transactions</h3>
                  <p className="text-xs text-gray-500">Latest checkout activity across your branches</p>
                </div>
                {canUsePos && (
                  <Link
                    href="/sales"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
                  >
                    View all
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {recentTransactions.length === 0 ? (
                <EmptyState
                  icon={<IconReceipt className="h-5 w-5" />}
                  title="No sales recorded yet"
                  description="Completed POS checkouts will appear here in real time."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                    <thead>
                      <tr>
                        <th className={`${TH_CLASS} pl-0`}>Receipt</th>
                        <th className={TH_CLASS}>Branch</th>
                        <th className={TH_CLASS}>Payment</th>
                        <th className={`${TH_CLASS} text-right`}>Total</th>
                        <th className={`${TH_CLASS} pr-0 text-right`}>Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800/80">
                      {recentTransactions.map((sale) => (
                        <tr key={sale.id} className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2">
                              {canUsePos ? (
                                <Link
                                  href={`/sales/${sale.id}`}
                                  className="font-mono text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                                >
                                  {sale.transaction_number}
                                </Link>
                              ) : (
                                <span className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
                                  {sale.transaction_number}
                                </span>
                              )}
                              {canUsePos && (
                                <Link
                                  href={`/sales/${sale.id}/receipt`}
                                  title="Print receipt"
                                  className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                                >
                                  <IconPrinter className="h-3.5 w-3.5" />
                                </Link>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-400 tabular-nums">{formatDateTime(sale.sold_at)}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {sale.store?.code}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {sale.payments?.map((p) => (
                                <PaymentBadge
                                  key={p.id}
                                  name={p.payment_method?.name}
                                  code={p.payment_method?.code}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-gray-900 tabular-nums dark:text-white">
                            {formatCurrency(sale.total_amount, currency)}
                          </td>
                          <td className="py-3 pl-4 text-right">
                            <StatusBadge status={sale.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className={`${CARD_CLASS} xl:col-span-5`}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Low-Stock Watchlist</h3>
                  <p className="text-xs text-gray-500">Items at or below their branch reorder point</p>
                </div>
                {canSeeInventory && (
                  <Link
                    href="/inventory?low_stock=1"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
                  >
                    Restock
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {lowStockItems.length === 0 ? (
                <EmptyState
                  icon={<IconCheck className="h-5 w-5 text-success-600" />}
                  title="All branch shelves are healthy"
                  description="No products are currently below their reorder alert threshold."
                />
              ) : (
                <div className="space-y-2.5">
                  {lowStockItems.map((item) => {
                    const threshold = item.reorder_level ?? item.product?.low_stock_threshold ?? 10;

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-gray-200/80 bg-gray-50/50 p-3 transition hover:border-error-200 dark:border-gray-800 dark:bg-gray-900/50"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {item.product?.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-600 shadow-theme-xs dark:bg-gray-800 dark:text-gray-300">
                              {item.store?.code}
                            </span>
                            <span className="font-mono text-[11px]">{item.product?.sku}</span>
                          </p>
                        </div>

                        <div className="w-32 shrink-0">
                          <StockLevelBar
                            quantity={item.quantity}
                            threshold={threshold}
                            unit={item.product?.unit}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
