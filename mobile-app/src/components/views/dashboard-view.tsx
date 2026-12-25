"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatCurrency, formatDateTime, paymentPillClass, statusPillClass } from "@/lib/format";
import type { ApiUser, AppSettings, DashboardResponse, Sale } from "@/lib/types";

interface DashboardViewProps {
  user: ApiUser;
  settings: AppSettings;
  onOpenPos: () => void;
  onSelectSale: (sale: Sale) => void;
}

export function DashboardView({ user, settings, onOpenPos, onSelectSale }: DashboardViewProps) {
  const [storeId, setStoreId] = useState("");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currency = settings.currency_symbol || "₱";
  const canUsePos = ["admin", "manager", "cashier"].includes(user.role);

  const load = useCallback(async (branchId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.dashboard(branchId || undefined);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .dashboard(storeId || undefined)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Failed to load dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId]);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
        <p className="font-semibold">{error}</p>
        <button
          type="button"
          onClick={() => void load(storeId)}
          className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const maxTrend = Math.max(1, ...data.sales_trend.map((d) => d.total));
  const maxStore = Math.max(1, ...data.sales_by_store.map((s) => s.total_sales));

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Good day, {user.name.split(" ")[0]}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live branch performance synced from Laravel MySQL API
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data.stores.length > 1 && (
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">All Accessible Stores</option>
              {data.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => void load(storeId)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Refresh
          </button>
          {canUsePos && (
            <button
              type="button"
              onClick={onOpenPos}
              className="h-10 rounded-xl bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600"
            >
              + New Sale
            </button>
          )}
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          {
            label: "Total Sales",
            value: formatCurrency(data.metrics.total_sales, currency),
            meta: "Completed revenue",
            accent: "text-brand-600 dark:text-brand-400",
          },
          {
            label: "Today's Sales",
            value: formatCurrency(data.metrics.today_sales, currency),
            meta: `${data.metrics.today_transactions} txn(s) today`,
            accent: "text-emerald-600 dark:text-emerald-400",
          },
          {
            label: "Active Products",
            value: data.metrics.total_products.toLocaleString(),
            meta: "Catalog SKUs",
            accent: "text-slate-900 dark:text-white",
          },
          {
            label: "Low-Stock Alerts",
            value: data.metrics.low_stock_count.toLocaleString(),
            meta: data.metrics.low_stock_count > 0 ? "Reorder needed" : "All stocked",
            accent:
              data.metrics.low_stock_count > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400",
          },
          {
            label: "Active Stores",
            value: data.metrics.total_stores.toLocaleString(),
            meta: "Connected branches",
            accent: "text-slate-900 dark:text-white",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {kpi.label}
            </p>
            <p className={`mt-2 text-lg font-extrabold tabular-nums sm:text-xl ${kpi.accent}`}>
              {kpi.value}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">{kpi.meta}</p>
          </div>
        ))}
      </div>

      {/* 7-Day Trend + Branch Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-7">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Last 7 Days Revenue</h2>
          <p className="mb-4 text-xs text-slate-500">Daily completed checkout volume ({currency})</p>

          <div className="flex h-44 items-end gap-2 pt-4">
            {data.sales_trend.map((day) => {
              const pct = Math.max(6, Math.round((day.total / maxTrend) * 100));
              return (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-semibold tabular-nums text-slate-500">
                    {day.total > 0 ? `${currency}${Math.round(day.total)}` : ""}
                  </span>
                  <div className="flex h-32 w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-brand-600 to-brand-400 transition-all"
                      style={{ height: `${day.total > 0 ? pct : 4}%` }}
                      title={`${day.label}: ${formatCurrency(day.total, currency)}`}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Branch Leaderboard</h2>
          <p className="mb-4 text-xs text-slate-500">Cumulative vs today&apos;s sales</p>

          <div className="space-y-3">
            {data.sales_by_store.map((s) => {
              const pct = Math.max(5, Math.round((s.total_sales / maxStore) * 100));
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      <span className="mr-1.5 font-mono text-[10px] text-brand-600 dark:text-brand-400">
                        {s.code}
                      </span>
                      {s.name}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(s.total_sales, currency)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] tabular-nums text-emerald-600 dark:text-emerald-400">
                    Today: {formatCurrency(s.today_sales, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Transactions & Low-Stock */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-7">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Recent Transactions</h2>
          {data.recent_transactions.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No sales yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recent_transactions.map((sale) => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => onSelectSale(sale)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                        {sale.transaction_number}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {sale.store?.code}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                      {formatDateTime(sale.sold_at)} · {sale.customer_name || "Walk-in"}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(sale.total_amount, currency)}
                    </p>
                    <div className="mt-1 flex items-center justify-end gap-1">
                      {sale.payments?.map((p) => (
                        <span
                          key={p.id}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${paymentPillClass(
                            p.payment_method?.code || p.payment_method?.name
                          )}`}
                        >
                          {p.payment_method?.name}
                        </span>
                      ))}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusPillClass(
                          sale.status
                        )}`}
                      >
                        {sale.status}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Low-Stock Watchlist</h2>
          {data.low_stock_items.length === 0 ? (
            <p className="py-6 text-center text-xs font-medium text-emerald-600">
              All branch shelves are well stocked!
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.low_stock_items.map((item) => {
                const threshold = item.reorder_level ?? item.product?.low_stock_threshold ?? 10;
                const pct = Math.max(6, Math.min(100, Math.round((item.quantity / Math.max(1, threshold * 2)) * 100)));

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {item.product?.name}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500">
                          {item.store?.code} · {item.product?.sku}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-rose-600 dark:text-rose-400">
                        {item.quantity} / {threshold}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-rose-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
