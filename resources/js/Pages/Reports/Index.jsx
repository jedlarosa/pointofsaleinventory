import { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import ApexChart from '../../Components/ApexChart';
import { EmptyState, PageHeader, StatCard, StockLevelBar } from '../../Components/UI';
import {
  IconBox,
  IconChart,
  IconDownload,
  IconFilter,
  IconLayers,
  IconReceipt,
  IconStore,
} from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  formatCurrency,
} from '../../lib/format';

const tabs = [
  { key: 'sales', label: 'Sales Summary' },
  { key: 'stores', label: 'Sales per Store' },
  { key: 'best_sellers', label: 'Best-Selling Products' },
  { key: 'inventory', label: 'Inventory Valuation' },
  { key: 'low_stock', label: 'Low-Stock Report' },
  { key: 'profit', label: 'Profit & Margin' },
];

export default function ReportsIndex({ stores, filters, report }) {
  const { settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [activeTab, setActiveTab] = useState('sales');
  const [storeId, setStoreId] = useState(filters?.store_id ?? '');
  const [period, setPeriod] = useState(filters?.period ?? 'daily');
  const [dateFrom, setDateFrom] = useState(filters?.date_from ?? '');
  const [dateTo, setDateTo] = useState(filters?.date_to ?? '');

  const submitFilter = (event) => {
    event.preventDefault();
    router.get(
      '/reports',
      { store_id: storeId, period, date_from: dateFrom, date_to: dateTo },
      { preserveState: true, replace: true },
    );
  };

  const buildExportUrl = (format) => {
    const params = new URLSearchParams({
      section: activeTab,
      format,
      store_id: storeId,
      period,
      date_from: dateFrom,
      date_to: dateTo,
    });

    return `/reports/export?${params.toString()}`;
  };

  const salesChartOptions = useMemo(
    () => ({
      series: [
        { name: 'Revenue', data: report.salesSeries.map((r) => r.total_sales) },
        { name: 'Gross Profit', data: report.profitSeries.map((r) => r.gross_profit) },
      ],
      colors: ['#465FFF', '#12B76A'],
      chart: {
        fontFamily: 'Outfit, sans-serif',
        type: 'area',
        height: 280,
        toolbar: { show: false },
      },
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2.5 },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.02 } },
      xaxis: { categories: report.salesSeries.map((r) => r.label) },
      yaxis: {
        labels: {
          formatter: (val) => `${currency}${Number(val).toLocaleString()}`,
        },
      },
      tooltip: {
        y: { formatter: (val) => formatCurrency(val, currency) },
      },
    }),
    [report.salesSeries, report.profitSeries, currency],
  );

  const storeBarOptions = useMemo(
    () => ({
      series: [
        {
          name: 'Branch Revenue',
          data: report.salesByStore.map((r) => r.total_sales),
        },
      ],
      colors: ['#465FFF'],
      chart: {
        fontFamily: 'Outfit, sans-serif',
        type: 'bar',
        height: 240,
        toolbar: { show: false },
      },
      plotOptions: {
        bar: { horizontal: true, borderRadius: 6, barHeight: '52%' },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories: report.salesByStore.map((r) => `${r.store_code} · ${r.store_name}`),
        labels: { formatter: (val) => `${currency}${Number(val).toLocaleString()}` },
      },
      tooltip: {
        y: { formatter: (val) => formatCurrency(val, currency) },
      },
    }),
    [report.salesByStore, currency],
  );

  const summary = report.summary;

  return (
    <AuthenticatedLayout>
      <Head title="Reports & Analytics" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <PageHeader
            title="Reports & Analytics"
            subtitle="Daily, weekly, and monthly revenue, branch comparison, stock valuation, and gross profit analysis."
            breadcrumb="Reports"
            actions={
              <>
                <a href={buildExportUrl('csv')} className={BTN_SECONDARY}>
                  <IconDownload className="h-4 w-4" />
                  Export CSV
                </a>
                <a
                  href={buildExportUrl('excel')}
                  className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-success-600 px-4 text-sm font-semibold text-white shadow-theme-xs transition hover:bg-success-700"
                >
                  <IconDownload className="h-4 w-4" />
                  Export Excel (.xls)
                </a>
              </>
            }
          />

          {/* Filter Strip */}
          <div className={CARD_CLASS}>
            <form onSubmit={submitFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Accessible Stores</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3">
                <select value={period} onChange={(e) => setPeriod(e.target.value)} className={SELECT_CLASS}>
                  <option value="daily">Daily Breakdown</option>
                  <option value="weekly">Weekly Breakdown</option>
                  <option value="monthly">Monthly Breakdown</option>
                </select>
              </div>
              <div className="lg:col-span-2">
                <input
                  type="date"
                  aria-label="Date from"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="lg:col-span-2">
                <input
                  type="date"
                  aria-label="Date to"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-2">
                <button type="submit" className={`${BTN_PRIMARY} w-full`}>
                  <IconFilter className="h-4 w-4" />
                  Apply
                </button>
              </div>
            </form>
          </div>

          {/* Executive KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              icon={<IconReceipt className="h-5 w-5" />}
              label="Total Revenue"
              value={formatCurrency(summary.total_revenue, currency)}
              meta={`${summary.transactions} completed sale(s)`}
              accent="brand"
            />
            <StatCard
              icon={<IconBox className="h-5 w-5" />}
              label="Cost of Goods (COGS)"
              value={formatCurrency(summary.total_cogs, currency)}
              meta="Direct product cost"
              accent="info"
            />
            <StatCard
              icon={<IconChart className="h-5 w-5" />}
              label="Gross Profit"
              value={formatCurrency(summary.gross_profit, currency)}
              meta={`${summary.margin_percent}% gross margin`}
              accent="success"
            />
            <StatCard
              icon={<IconStore className="h-5 w-5" />}
              label="VAT & Discounts"
              value={formatCurrency(summary.total_tax, currency)}
              meta={`Discounts: ${formatCurrency(summary.total_discount, currency)}`}
              accent="warning"
            />
            <StatCard
              icon={<IconLayers className="h-5 w-5" />}
              label="Inventory Valuation"
              value={formatCurrency(summary.inventory_cost_value, currency)}
              meta={`Retail: ${formatCurrency(summary.inventory_retail_value, currency)}`}
              accent="brand"
            />
          </div>

          {/* Report Tabs & Tables */}
          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-wrap items-center gap-1.5 rounded-xl bg-gray-100/80 p-1.5 dark:bg-gray-900">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    activeTab === tab.key
                      ? 'bg-white text-brand-600 shadow-theme-xs dark:bg-gray-800 dark:text-brand-400'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.key === 'low_stock' && summary.low_stock_count > 0 && (
                    <span className="rounded-full bg-error-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {summary.low_stock_count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {(activeTab === 'sales' || activeTab === 'profit') && report.salesSeries.length > 0 && (
              <div className="mb-6 rounded-2xl border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                <ApexChart id={`reportChart-${activeTab}`} options={salesChartOptions} />
              </div>
            )}

            {activeTab === 'stores' && report.salesByStore.length > 0 && (
              <div className="mb-6 rounded-2xl border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                <ApexChart id="storeComparisonChart" options={storeBarOptions} />
              </div>
            )}

            {/* Tab 1: Sales Summary */}
            {activeTab === 'sales' && (
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Period</th>
                        <th className={`${TH_CLASS} text-right`}>Transactions</th>
                        <th className={`${TH_CLASS} text-right`}>Subtotal</th>
                        <th className={`${TH_CLASS} text-right`}>Discounts</th>
                        <th className={`${TH_CLASS} text-right`}>VAT / Tax</th>
                        <th className={`${TH_CLASS} text-right`}>Total Sales</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {report.salesSeries.length === 0 ? (
                        <tr>
                          <td colSpan={6}>
                            <EmptyState
                              icon={<IconChart className="h-5 w-5" />}
                              title="No sales in this date range"
                              description="Try widening the date range or selecting all branches."
                            />
                          </td>
                        </tr>
                      ) : (
                        report.salesSeries.map((r) => (
                          <tr key={r.label} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">{r.label}</td>
                            <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">{r.transactions}</td>
                            <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                              {formatCurrency(r.subtotal, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right text-error-600 dark:text-error-400">
                              {formatCurrency(r.discount, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                              {formatCurrency(r.tax, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold text-gray-900 dark:text-white">
                              {formatCurrency(r.total_sales, currency)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: Sales per Store */}
            {activeTab === 'stores' && (
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Code</th>
                        <th className={TH_CLASS}>Store Branch</th>
                        <th className={`${TH_CLASS} text-right`}>Transactions</th>
                        <th className={`${TH_CLASS} text-right`}>Discounts</th>
                        <th className={`${TH_CLASS} text-right`}>VAT / Tax</th>
                        <th className={`${TH_CLASS} text-right`}>Total Sales</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {report.salesByStore.map((r) => (
                        <tr key={r.store_id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3.5">
                            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {r.store_code}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">{r.store_name}</td>
                          <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">{r.transactions}</td>
                          <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                            {formatCurrency(r.total_discount, currency)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                            {formatCurrency(r.total_tax, currency)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-brand-600 dark:text-brand-400">
                            {formatCurrency(r.total_sales, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 3: Best-Selling Products */}
            {activeTab === 'best_sellers' && (
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Rank</th>
                        <th className={TH_CLASS}>SKU</th>
                        <th className={TH_CLASS}>Product</th>
                        <th className={`${TH_CLASS} text-right`}>Units Sold</th>
                        <th className={`${TH_CLASS} text-right`}>Revenue</th>
                        <th className={`${TH_CLASS} text-right`}>COGS</th>
                        <th className={`${TH_CLASS} text-right`}>Gross Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {report.bestSellingProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7}>
                            <EmptyState
                              icon={<IconBox className="h-5 w-5" />}
                              title="No product sales in this period"
                              description="Best sellers are ranked by units sold across completed checkouts."
                            />
                          </td>
                        </tr>
                      ) : (
                        report.bestSellingProducts.map((r, idx) => (
                          <tr key={r.product_id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-3.5 font-mono text-xs font-bold text-gray-400">#{idx + 1}</td>
                            <td className="px-4 py-3.5 font-mono text-xs text-gray-500">{r.sku}</td>
                            <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">
                              {r.product_name}
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold text-gray-900 dark:text-white">
                              {r.units_sold}
                            </td>
                            <td className="px-4 py-3.5 text-right text-gray-700 dark:text-gray-300">
                              {formatCurrency(r.revenue, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right text-gray-500">{formatCurrency(r.cost, currency)}</td>
                            <td className="px-4 py-3.5 text-right font-bold text-success-600 dark:text-success-400">
                              {formatCurrency(r.profit, currency)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 4: Inventory Valuation */}
            {activeTab === 'inventory' && (
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Branch</th>
                        <th className={TH_CLASS}>SKU</th>
                        <th className={TH_CLASS}>Product</th>
                        <th className={TH_CLASS}>Stock Health</th>
                        <th className={`${TH_CLASS} text-right`}>Cost Value</th>
                        <th className={`${TH_CLASS} text-right`}>Retail Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {report.inventoryReport.map((r) => (
                        <tr key={r.id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3.5">
                            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {r.store_code}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-gray-500">{r.sku}</td>
                          <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-white">{r.product_name}</td>
                          <td className="px-4 py-3.5">
                            <StockLevelBar quantity={r.quantity} threshold={r.reorder_level} />
                          </td>
                          <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">
                            {formatCurrency(r.cost_value, currency)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(r.retail_value, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 5: Low-Stock Report */}
            {activeTab === 'low_stock' && (
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Branch</th>
                        <th className={TH_CLASS}>SKU</th>
                        <th className={TH_CLASS}>Product</th>
                        <th className={TH_CLASS}>Current vs Reorder</th>
                        <th className={`${TH_CLASS} text-right`}>Suggested Restock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {report.lowStockReport.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            <EmptyState
                              icon={<IconLayers className="h-5 w-5 text-success-600" />}
                              title="Zero low-stock items"
                              description="Every tracked product is comfortably above its reorder level."
                            />
                          </td>
                        </tr>
                      ) : (
                        report.lowStockReport.map((r) => (
                          <tr key={r.id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-3.5 font-semibold text-gray-800 dark:text-white">{r.store_name}</td>
                            <td className="px-4 py-3.5 font-mono text-xs text-gray-500">{r.sku}</td>
                            <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-white">{r.product_name}</td>
                            <td className="px-4 py-3.5">
                              <StockLevelBar quantity={r.quantity} threshold={r.reorder_level} />
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                                +{Math.max(1, r.reorder_level * 2 - r.quantity)} units
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 6: Profit Report */}
            {activeTab === 'profit' && (
              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Period</th>
                        <th className={`${TH_CLASS} text-right`}>Sales</th>
                        <th className={`${TH_CLASS} text-right`}>Revenue</th>
                        <th className={`${TH_CLASS} text-right`}>COGS</th>
                        <th className={`${TH_CLASS} text-right`}>Gross Profit</th>
                        <th className={`${TH_CLASS} text-right`}>Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-gray-800">
                      {report.profitSeries.length === 0 ? (
                        <tr>
                          <td colSpan={6}>
                            <EmptyState
                              icon={<IconChart className="h-5 w-5" />}
                              title="No profit data in this period"
                              description="Complete POS sales to track gross profit and margin trends."
                            />
                          </td>
                        </tr>
                      ) : (
                        report.profitSeries.map((r) => (
                          <tr key={r.label} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">{r.label}</td>
                            <td className="px-4 py-3.5 text-right text-gray-600 dark:text-gray-300">{r.transactions}</td>
                            <td className="px-4 py-3.5 text-right text-gray-700 dark:text-gray-300">
                              {formatCurrency(r.revenue, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right text-gray-500">{formatCurrency(r.cogs, currency)}</td>
                            <td className="px-4 py-3.5 text-right font-bold text-success-600 dark:text-success-400">
                              {formatCurrency(r.gross_profit, currency)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-400">
                                {r.margin_percent}%
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
