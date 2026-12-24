<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StoreInventory;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $context = $this->resolveFilterContext($request);
        $data = $this->buildReportData($context);

        return Inertia::render('Reports/Index', [
            'stores' => $context['stores'],
            'filters' => [
                'store_id' => $context['selected_store_id'] ? (string) $context['selected_store_id'] : '',
                'period' => $context['period'],
                'date_from' => $context['date_from'],
                'date_to' => $context['date_to'],
            ],
            'report' => $data,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $context = $this->resolveFilterContext($request);
        $data = $this->buildReportData($context);

        $section = $request->string('section', 'sales')->toString();
        $format = $request->string('format', 'csv')->toString();

        [$filenamePrefix, $headers, $rows] = match ($section) {
            'stores' => [
                'sales-per-store',
                ['Store Code', 'Store Name', 'Transactions', 'Total Sales (PHP)', 'Total Tax (PHP)', 'Total Discount (PHP)'],
                collect($data['salesByStore'])->map(fn ($r) => [
                    $r['store_code'],
                    $r['store_name'],
                    $r['transactions'],
                    number_format((float) $r['total_sales'], 2, '.', ''),
                    number_format((float) $r['total_tax'], 2, '.', ''),
                    number_format((float) $r['total_discount'], 2, '.', ''),
                ])->all(),
            ],
            'best_sellers' => [
                'best-selling-products',
                ['SKU', 'Product Name', 'Units Sold', 'Revenue (PHP)', 'Cost (PHP)', 'Gross Profit (PHP)'],
                collect($data['bestSellingProducts'])->map(fn ($r) => [
                    $r['sku'],
                    $r['product_name'],
                    $r['units_sold'],
                    number_format((float) $r['revenue'], 2, '.', ''),
                    number_format((float) $r['cost'], 2, '.', ''),
                    number_format((float) $r['profit'], 2, '.', ''),
                ])->all(),
            ],
            'inventory' => [
                'inventory-report',
                ['Store', 'SKU', 'Product Name', 'Category', 'Quantity', 'Reorder Level', 'Unit Cost (PHP)', 'Stock Cost Value (PHP)', 'Retail Value (PHP)'],
                collect($data['inventoryReport'])->map(fn ($r) => [
                    $r['store_name'],
                    $r['sku'],
                    $r['product_name'],
                    $r['category_name'],
                    $r['quantity'],
                    $r['reorder_level'],
                    number_format((float) $r['purchase_price'], 2, '.', ''),
                    number_format((float) $r['cost_value'], 2, '.', ''),
                    number_format((float) $r['retail_value'], 2, '.', ''),
                ])->all(),
            ],
            'low_stock' => [
                'low-stock-report',
                ['Store', 'SKU', 'Product Name', 'Current Stock', 'Reorder Level', 'Shortage'],
                collect($data['lowStockReport'])->map(fn ($r) => [
                    $r['store_name'],
                    $r['sku'],
                    $r['product_name'],
                    $r['quantity'],
                    $r['reorder_level'],
                    max(0, $r['reorder_level'] - $r['quantity']),
                ])->all(),
            ],
            'profit' => [
                'profit-report',
                ['Period', 'Transactions', 'Revenue (PHP)', 'COGS (PHP)', 'Gross Profit (PHP)', 'Margin (%)'],
                collect($data['profitSeries'])->map(fn ($r) => [
                    $r['label'],
                    $r['transactions'],
                    number_format((float) $r['revenue'], 2, '.', ''),
                    number_format((float) $r['cogs'], 2, '.', ''),
                    number_format((float) $r['gross_profit'], 2, '.', ''),
                    number_format((float) $r['margin_percent'], 2, '.', ''),
                ])->all(),
            ],
            default => [
                'sales-summary',
                ['Period', 'Transactions', 'Subtotal (PHP)', 'Discount (PHP)', 'VAT/Tax (PHP)', 'Total Sales (PHP)'],
                collect($data['salesSeries'])->map(fn ($r) => [
                    $r['label'],
                    $r['transactions'],
                    number_format((float) $r['subtotal'], 2, '.', ''),
                    number_format((float) $r['discount'], 2, '.', ''),
                    number_format((float) $r['tax'], 2, '.', ''),
                    number_format((float) $r['total_sales'], 2, '.', ''),
                ])->all(),
            ],
        };

        $dateSuffix = now()->format('Y-m-d');

        if ($format === 'excel') {
            $filename = "{$filenamePrefix}-{$dateSuffix}.xls";

            return response()->streamDownload(function () use ($headers, $rows, $filenamePrefix): void {
                echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
                echo "<?mso-application progid=\"Excel.Sheet\"?>\n";
                echo '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
                echo '<Styles><Style ss:ID="Header"><Font ss:Bold="1"/></Style></Styles>';
                echo '<Worksheet ss:Name="'.htmlspecialchars(substr($filenamePrefix, 0, 31), ENT_XML1).'"><Table>';
                echo '<Row>';
                foreach ($headers as $heading) {
                    echo '<Cell ss:StyleID="Header"><Data ss:Type="String">'.htmlspecialchars((string) $heading, ENT_XML1).'</Data></Cell>';
                }
                echo '</Row>';
                foreach ($rows as $row) {
                    echo '<Row>';
                    foreach ($row as $cell) {
                        $isNum = is_numeric($cell);
                        $type = $isNum ? 'Number' : 'String';
                        echo '<Cell><Data ss:Type="'.$type.'">'.htmlspecialchars((string) $cell, ENT_XML1).'</Data></Cell>';
                    }
                    echo '</Row>';
                }
                echo '</Table></Worksheet></Workbook>';
            }, $filename, [
                'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
            ]);
        }

        $filename = "{$filenamePrefix}-{$dateSuffix}.csv";

        return response()->streamDownload(function () use ($headers, $rows): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            // UTF-8 BOM for Microsoft Excel compatibility with PHP peso symbol.
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $headers);
            foreach ($rows as $row) {
                fputcsv($out, $row);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function resolveFilterContext(Request $request): array
    {
        $user = $request->user();
        $stores = $user->accessibleStoresQuery()->orderBy('name')->get(['id', 'name', 'code']);
        $accessibleIds = $stores->pluck('id')->all();

        $selectedStoreId = $request->integer('store_id') ?: null;
        if ($selectedStoreId && ! in_array($selectedStoreId, $accessibleIds, true)) {
            abort(403);
        }

        $period = in_array($request->string('period')->toString(), ['daily', 'weekly', 'monthly'], true)
            ? $request->string('period')->toString()
            : 'daily';

        $dateFrom = trim((string) $request->string('date_from')) ?: now()->subDays(29)->toDateString();
        $dateTo = trim((string) $request->string('date_to')) ?: now()->toDateString();

        return [
            'stores' => $stores,
            'selected_store_id' => $selectedStoreId,
            'scoped_store_ids' => $selectedStoreId ? [$selectedStoreId] : $accessibleIds,
            'period' => $period,
            'date_from' => $dateFrom,
            'date_to' => $dateTo,
        ];
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function buildReportData(array $context): array
    {
        $scopedStoreIds = $context['scoped_store_ids'];
        $dateFrom = Carbon::parse($context['date_from'])->startOfDay();
        $dateTo = Carbon::parse($context['date_to'])->endOfDay();
        $period = $context['period'];

        $sales = Sale::query()
            ->with(['store:id,name,code', 'items:id,sale_id,quantity,cost_price,line_total'])
            ->whereIn('store_id', $scopedStoreIds)
            ->where('status', Sale::STATUS_COMPLETED)
            ->whereBetween('sold_at', [$dateFrom, $dateTo])
            ->orderBy('sold_at')
            ->get();

        // 1. Grouped Sales & Profit Series (daily / weekly / monthly)
        $groupedSales = [];
        $totalRevenue = 0.0;
        $totalCogs = 0.0;
        $totalTax = 0.0;
        $totalDiscount = 0.0;

        foreach ($sales as $sale) {
            $bucket = match ($period) {
                'weekly' => $sale->sold_at->copy()->startOfWeek()->format('Y-m-d').' (W'.$sale->sold_at->format('W').')',
                'monthly' => $sale->sold_at->format('Y-m'),
                default => $sale->sold_at->format('Y-m-d'),
            };

            $saleCogs = (float) $sale->items->sum(fn ($item) => (float) $item->cost_price * (int) $item->quantity);
            $saleRevenue = (float) $sale->total_amount;

            $totalRevenue += $saleRevenue;
            $totalCogs += $saleCogs;
            $totalTax += (float) $sale->tax_amount;
            $totalDiscount += (float) $sale->discount_amount;

            if (! isset($groupedSales[$bucket])) {
                $groupedSales[$bucket] = [
                    'label' => $bucket,
                    'transactions' => 0,
                    'subtotal' => 0.0,
                    'discount' => 0.0,
                    'tax' => 0.0,
                    'total_sales' => 0.0,
                    'revenue' => 0.0,
                    'cogs' => 0.0,
                    'gross_profit' => 0.0,
                    'margin_percent' => 0.0,
                ];
            }

            $groupedSales[$bucket]['transactions']++;
            $groupedSales[$bucket]['subtotal'] += (float) $sale->subtotal;
            $groupedSales[$bucket]['discount'] += (float) $sale->discount_amount;
            $groupedSales[$bucket]['tax'] += (float) $sale->tax_amount;
            $groupedSales[$bucket]['total_sales'] += $saleRevenue;
            $groupedSales[$bucket]['revenue'] += $saleRevenue;
            $groupedSales[$bucket]['cogs'] += $saleCogs;
        }

        $series = collect($groupedSales)->map(function (array $row): array {
            $grossProfit = round($row['revenue'] - $row['cogs'], 2);
            $margin = $row['revenue'] > 0 ? round(($grossProfit / $row['revenue']) * 100, 2) : 0.0;

            return [
                'label' => $row['label'],
                'transactions' => $row['transactions'],
                'subtotal' => round($row['subtotal'], 2),
                'discount' => round($row['discount'], 2),
                'tax' => round($row['tax'], 2),
                'total_sales' => round($row['total_sales'], 2),
                'revenue' => round($row['revenue'], 2),
                'cogs' => round($row['cogs'], 2),
                'gross_profit' => $grossProfit,
                'margin_percent' => $margin,
            ];
        })->values()->all();

        // 2. Sales per Store
        $salesByStore = $context['stores']->map(function ($store) use ($sales): array {
            $storeSales = $sales->where('store_id', $store->id);

            return [
                'store_id' => $store->id,
                'store_code' => $store->code,
                'store_name' => $store->name,
                'transactions' => $storeSales->count(),
                'total_sales' => round((float) $storeSales->sum('total_amount'), 2),
                'total_tax' => round((float) $storeSales->sum('tax_amount'), 2),
                'total_discount' => round((float) $storeSales->sum('discount_amount'), 2),
            ];
        })->values()->all();

        // 3. Best-Selling Products
        $bestSellingProducts = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->whereIn('sales.store_id', $scopedStoreIds)
            ->where('sales.status', Sale::STATUS_COMPLETED)
            ->whereBetween('sales.sold_at', [$dateFrom, $dateTo])
            ->select([
                'sale_items.product_id',
                'sale_items.sku',
                'sale_items.product_name',
                DB::raw('SUM(sale_items.quantity) as units_sold'),
                DB::raw('SUM(sale_items.line_total) as revenue'),
                DB::raw('SUM(sale_items.cost_price * sale_items.quantity) as cost'),
            ])
            ->groupBy('sale_items.product_id', 'sale_items.sku', 'sale_items.product_name')
            ->orderByDesc('units_sold')
            ->limit(25)
            ->get()
            ->map(function ($row): array {
                $revenue = round((float) $row->revenue, 2);
                $cost = round((float) $row->cost, 2);

                return [
                    'product_id' => (int) $row->product_id,
                    'sku' => $row->sku,
                    'product_name' => $row->product_name,
                    'units_sold' => (int) $row->units_sold,
                    'revenue' => $revenue,
                    'cost' => $cost,
                    'profit' => round($revenue - $cost, 2),
                ];
            })
            ->all();

        // 4. Inventory & Low-Stock Reports
        $inventoryRows = StoreInventory::query()
            ->with(['store:id,name,code', 'product.category:id,name'])
            ->whereIn('store_id', $scopedStoreIds)
            ->get()
            ->map(function (StoreInventory $inv): array {
                $product = $inv->product;
                $reorder = $inv->reorder_level ?? $product->low_stock_threshold;
                $costVal = round((float) $product->purchase_price * $inv->quantity, 2);
                $retailVal = round((float) $product->selling_price * $inv->quantity, 2);

                return [
                    'id' => $inv->id,
                    'store_name' => $inv->store->name,
                    'store_code' => $inv->store->code,
                    'sku' => $product->sku,
                    'product_name' => $product->name,
                    'category_name' => $product->category?->name ?? 'Uncategorized',
                    'quantity' => (int) $inv->quantity,
                    'reorder_level' => (int) $reorder,
                    'purchase_price' => (float) $product->purchase_price,
                    'selling_price' => (float) $product->selling_price,
                    'cost_value' => $costVal,
                    'retail_value' => $retailVal,
                    'is_low_stock' => $inv->quantity <= $reorder,
                ];
            })
            ->sortBy('quantity')
            ->values();

        $lowStockReport = $inventoryRows->where('is_low_stock', true)->values()->all();
        $grossProfit = round($totalRevenue - $totalCogs, 2);

        return [
            'summary' => [
                'transactions' => $sales->count(),
                'total_revenue' => round($totalRevenue, 2),
                'total_cogs' => round($totalCogs, 2),
                'gross_profit' => $grossProfit,
                'margin_percent' => $totalRevenue > 0 ? round(($grossProfit / $totalRevenue) * 100, 2) : 0.0,
                'total_tax' => round($totalTax, 2),
                'total_discount' => round($totalDiscount, 2),
                'inventory_cost_value' => round((float) $inventoryRows->sum('cost_value'), 2),
                'inventory_retail_value' => round((float) $inventoryRows->sum('retail_value'), 2),
                'low_stock_count' => count($lowStockReport),
            ],
            'salesSeries' => $series,
            'profitSeries' => $series,
            'salesByStore' => $salesByStore,
            'bestSellingProducts' => $bestSellingProducts,
            'inventoryReport' => $inventoryRows->all(),
            'lowStockReport' => $lowStockReport,
        ];
    }
}
