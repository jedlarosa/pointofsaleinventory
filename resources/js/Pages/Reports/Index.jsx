import { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import ApexChart from '../../Components/ApexChart';
import { IconDownload } from '../../Components/Icons';
import { CARD_CLASS, INPUT_CLASS, SELECT_CLASS, formatCurrency } from '../../lib/format';

const tabs = [
  { key: 'sales', label: 'Sales Summary' },
  { key: 'stores', label: 'Sales per Store' },
  { key: 'best_sellers', label: 'Best-Selling Products' },
  { key: 'inventory', label: 'Inventory Valuation' },
  { key: 'low_stock', label: 'Low-Stock Report' },
  { key: 'profit', label: 'Profit Report' },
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
      colors: ['#465fff', '#12b76a'],
      chart: {
        fontFamily: 'Outfit, sans-serif',
        type: 'area',
        height: 280,
        toolbar: { show: false },
      },
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2 },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.05 } },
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

  const summary = report.summary;

  return (
    <AuthenticatedLayout>
      <Head title="Reports & Analytics" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) space-y-6 p-4 md:p-6">
          <Breadcrumb pageName="Reports & Exports" />

          {/* Filter & Export Card */}
          <div className={CARD_CLASS}>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Business Reports</h3>
                <p className="text-sm text-gray-500">
                  Daily, weekly, and monthly sales, branch performance, stock valuation, and profit reports.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildExportUrl('csv')}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 px-3.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-white/[0.03]"
                >
                  <IconDownload />
                  Export CSV
                </a>
                <a
                  href={buildExportUrl('excel')}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-success-600 px-3.5 text-sm font-medium text-white hover:bg-success-700"
                >
                  <IconDownload />
                  Export Excel (.xls)
                </a>
              </div>
            </div>

            <form onSubmit={submitFilter} className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-3">
                <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Accessible Stores</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select value={period} onChange={(e) => setPeriod(e.target.value)} className={SELECT_CLASS}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-3">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-1">
                <button
                  type="submit"
                  className="h-11 w-full rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Run
                </button>
              </div>
            </form>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              { label: 'Total Revenue', value: formatCurrency(summary.total_revenue, currency), sub: `${summary.transactions} sales` },
              { label: 'COGS', value: formatCurrency(summary.total_cogs, currency), sub: 'Cost of goods sold' },
              { label: 'Gross Profit', value: formatCurrency(summary.gross_profit, currency), sub: `${summary.margin_percent}% margin`, accent: 'text-success-600 dark:text-success-400' },
              { label: 'VAT / Tax', value: formatCurrency(summary.total_tax, currency), sub: `Discounts: ${formatCurrency(summary.total_discount, currency)}` },
              { label: 'Stock Cost Value', value: formatCurrency(summary.inventory_cost_value, currency), sub: `Retail: ${formatCurrency(summary.inventory_retail_value, currency)}` },
            ].map((item) => (
              <div key={item.label} className={CARD_CLASS}>
                <p className="text-xs font-medium text-gray-500">{item.label}</p>
                <p className={`mt-1 text-lg font-bold ${item.accent ?? 'text-gray-900 dark:text-white'}`}>
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">{item.sub}</p>
              </div>
            ))}
          </div>

          {/* Tabs + Content */}
          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 pb-4 dark:border-gray-800">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    activeTab === tab.key
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {tab.label}
                  {tab.key === 'low_stock' && summary.low_stock_count > 0 && (
                    <span className="ml-1.5 rounded-full bg-error-500 px-1.5 py-0.5 text-[10px] text-white">
                      {summary.low_stock_count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {(activeTab === 'sales' || activeTab === 'profit') && report.salesSeries.length > 0 && (
              <div className="mb-6">
                <ApexChart id={`reportChart-${activeTab}`} options={salesChartOptions} />
              </div>
            )}

            {/* Tab 1: Sales Summary */}
            {activeTab === 'sales' && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">Period</th>
                      <th className="px-3 py-3 text-right">Transactions</th>
                      <th className="px-3 py-3 text-right">Subtotal</th>
                      <th className="px-3 py-3 text-right">Discount</th>
                      <th className="px-3 py-3 text-right">VAT / Tax</th>
                      <th className="pl-3 py-3 text-right">Total Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {report.salesSeries.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-500">
                          No sales in this date range.
                        </td>
                      </tr>
                    )}
                    {report.salesSeries.map((r) => (
                      <tr key={r.label}>
                        <td className="py-3 pr-4 font-semibold text-gray-900 dark:text-white">{r.label}</td>
                        <td className="px-3 py-3 text-right">{r.transactions}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.subtotal, currency)}</td>
                        <td className="px-3 py-3 text-right text-error-600">{formatCurrency(r.discount, currency)}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.tax, currency)}</td>
                        <td className="pl-3 py-3 text-right font-bold text-gray-900 dark:text-white">
                          {formatCurrency(r.total_sales, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 2: Sales per Store */}
            {activeTab === 'stores' && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">Code</th>
                      <th className="px-3 py-3">Store Name</th>
                      <th className="px-3 py-3 text-right">Transactions</th>
                      <th className="px-3 py-3 text-right">Discounts</th>
                      <th className="px-3 py-3 text-right">VAT / Tax</th>
                      <th className="pl-3 py-3 text-right">Total Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {report.salesByStore.map((r) => (
                      <tr key={r.store_id}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold">{r.store_code}</td>
                        <td className="px-3 py-3 font-semibold text-gray-900 dark:text-white">{r.store_name}</td>
                        <td className="px-3 py-3 text-right">{r.transactions}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.total_discount, currency)}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.total_tax, currency)}</td>
                        <td className="pl-3 py-3 text-right font-bold text-brand-600 dark:text-brand-400">
                          {formatCurrency(r.total_sales, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 3: Best-Selling Products */}
            {activeTab === 'best_sellers' && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">SKU</th>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3 text-right">Units Sold</th>
                      <th className="px-3 py-3 text-right">Revenue</th>
                      <th className="px-3 py-3 text-right">Cost</th>
                      <th className="pl-3 py-3 text-right">Gross Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {report.bestSellingProducts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-500">
                          No product sales in this date range.
                        </td>
                      </tr>
                    )}
                    {report.bestSellingProducts.map((r) => (
                      <tr key={r.product_id}>
                        <td className="py-3 pr-4 font-mono text-xs">{r.sku}</td>
                        <td className="px-3 py-3 font-semibold text-gray-900 dark:text-white">{r.product_name}</td>
                        <td className="px-3 py-3 text-right font-bold">{r.units_sold}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.revenue, currency)}</td>
                        <td className="px-3 py-3 text-right text-gray-500">{formatCurrency(r.cost, currency)}</td>
                        <td className="pl-3 py-3 text-right font-bold text-success-600 dark:text-success-400">
                          {formatCurrency(r.profit, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 4: Inventory Valuation */}
            {activeTab === 'inventory' && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">Store</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3 text-right">Qty</th>
                      <th className="px-3 py-3 text-right">Cost Value</th>
                      <th className="pl-3 py-3 text-right">Retail Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {report.inventoryReport.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 text-xs font-semibold">{r.store_code}</td>
                        <td className="px-3 py-3 font-mono text-xs text-gray-500">{r.sku}</td>
                        <td className="px-3 py-3 font-medium text-gray-900 dark:text-white">{r.product_name}</td>
                        <td className="px-3 py-3 text-right font-semibold">{r.quantity}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.cost_value, currency)}</td>
                        <td className="pl-3 py-3 text-right font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(r.retail_value, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 5: Low-Stock Report */}
            {activeTab === 'low_stock' && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">Store</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3 text-right">Current Stock</th>
                      <th className="px-3 py-3 text-right">Reorder Level</th>
                      <th className="pl-3 py-3 text-right">Recommended Restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {report.lowStockReport.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-success-600">
                          No low-stock items!
                        </td>
                      </tr>
                    )}
                    {report.lowStockReport.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-semibold">{r.store_name}</td>
                        <td className="px-3 py-3 font-mono text-xs">{r.sku}</td>
                        <td className="px-3 py-3 font-medium text-gray-900 dark:text-white">{r.product_name}</td>
                        <td className="px-3 py-3 text-right font-bold text-error-600">{r.quantity}</td>
                        <td className="px-3 py-3 text-right">{r.reorder_level}</td>
                        <td className="pl-3 py-3 text-right font-semibold text-brand-600">
                          +{Math.max(1, r.reorder_level * 2 - r.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 6: Profit Report */}
            {activeTab === 'profit' && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase text-gray-500">
                      <th className="py-3 pr-4">Period</th>
                      <th className="px-3 py-3 text-right">Sales Count</th>
                      <th className="px-3 py-3 text-right">Revenue</th>
                      <th className="px-3 py-3 text-right">COGS</th>
                      <th className="px-3 py-3 text-right">Gross Profit</th>
                      <th className="pl-3 py-3 text-right">Margin %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {report.profitSeries.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-500">
                          No sales recorded in this period.
                        </td>
                      </tr>
                    )}
                    {report.profitSeries.map((r) => (
                      <tr key={r.label}>
                        <td className="py-3 pr-4 font-semibold text-gray-900 dark:text-white">{r.label}</td>
                        <td className="px-3 py-3 text-right">{r.transactions}</td>
                        <td className="px-3 py-3 text-right">{formatCurrency(r.revenue, currency)}</td>
                        <td className="px-3 py-3 text-right text-gray-500">{formatCurrency(r.cogs, currency)}</td>
                        <td className="px-3 py-3 text-right font-bold text-success-600 dark:text-success-400">
                          {formatCurrency(r.gross_profit, currency)}
                        </td>
                        <td className="pl-3 py-3 text-right font-semibold">{r.margin_percent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
