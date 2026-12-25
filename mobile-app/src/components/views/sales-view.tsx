"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatCurrency, formatDateTime, paymentPillClass, statusPillClass } from "@/lib/format";
import type { ApiUser, AppSettings, Sale } from "@/lib/types";

interface SalesViewProps {
  user: ApiUser;
  settings: AppSettings;
  onSelectSale: (sale: Sale) => void;
  refreshTick: number;
}

export function SalesView({ user, settings, onSelectSale, refreshTick }: SalesViewProps) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [storeId, setStoreId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currency = settings.currency_symbol || "₱";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.sales({
        store_id: storeId || undefined,
        status: status || undefined,
        search: search.trim() || undefined,
      });
      setSales(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load sales history.");
    } finally {
      setLoading(false);
    }
  }, [storeId, status, search]);

  useEffect(() => {
    let active = true;
    api
      .sales({
        store_id: storeId || undefined,
        status: status || undefined,
        search: search.trim() || undefined,
      })
      .then((res) => {
        if (!active) return;
        setSales(res.data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Failed to load sales history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId, status, search, refreshTick]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sales History</h1>
          <p className="text-xs text-slate-500">Tap any transaction to print receipt or process void/refund.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900/70">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search receipt # or customer..."
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 sm:col-span-5 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <select
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 sm:col-span-4 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="">All Branches</option>
          {user.stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 sm:col-span-3 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="voided">Voided</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
        {loading && sales.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading transactions...</div>
        ) : sales.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No sales found.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sales.map((sale) => (
              <button
                key={sale.id}
                type="button"
                onClick={() => onSelectSale(sale)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                      {sale.transaction_number}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {sale.store?.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusPillClass(
                        sale.status
                      )}`}
                    >
                      {sale.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] tabular-nums text-slate-500">
                    {formatDateTime(sale.sold_at)} · {sale.user?.name} · {sale.customer_name || "Walk-in"}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(sale.total_amount, currency)}
                  </p>
                  <div className="mt-1 flex justify-end gap-1">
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
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
