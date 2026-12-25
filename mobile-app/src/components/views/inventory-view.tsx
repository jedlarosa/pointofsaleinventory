"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, movementLabel } from "@/lib/format";
import type { ApiUser, InventoryRow, StockMovement, StockTransfer } from "@/lib/types";

interface InventoryViewProps {
  user: ApiUser;
}

export function InventoryView({ user }: InventoryViewProps) {
  const [subTab, setSubTab] = useState<"stock" | "transfers" | "movements">("stock");
  const [storeId, setStoreId] = useState("");
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);

  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  // Adjustment modal state
  const [adjustTarget, setAdjustTarget] = useState<InventoryRow | null>(null);
  const [adjDirection, setAdjDirection] = useState<"in" | "out">("in");
  const [adjQty, setAdjQty] = useState(1);
  const [adjNotes, setAdjNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Transfer form state
  const [fromStore, setFromStore] = useState(user.stores[0]?.id ? String(user.stores[0].id) : "");
  const [toStore, setToStore] = useState(user.stores[1]?.id ? String(user.stores[1].id) : "");
  const [trfProduct, setTrfProduct] = useState("");
  const [trfQty, setTrfQty] = useState(1);
  const [trfNotes, setTrfNotes] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (subTab === "stock") {
        const res = await api.inventory({
          store_id: storeId || undefined,
          search: search.trim() || undefined,
          low_stock: lowOnly,
        });
        setRows(res.data);
        if (!trfProduct && res.data[0]?.product_id) {
          setTrfProduct(String(res.data[0].product_id));
        }
      } else if (subTab === "transfers") {
        const [trfRes, invRes] = await Promise.all([api.transfers(), api.inventory()]);
        setTransfers(trfRes.data);
        if (rows.length === 0) setRows(invRes.data);
        if (!trfProduct && invRes.data[0]?.product_id) {
          setTrfProduct(String(invRes.data[0].product_id));
        }
      } else {
        const res = await api.movements(storeId || undefined);
        setMovements(res.data);
      }
    } catch (err) {
      setMessage({
        tone: "err",
        text: err instanceof ApiError ? err.message : "Failed to fetch inventory data.",
      });
    } finally {
      setLoading(false);
    }
  }, [subTab, storeId, search, lowOnly, trfProduct, rows.length]);

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        if (subTab === "stock") {
          const res = await api.inventory({
            store_id: storeId || undefined,
            search: search.trim() || undefined,
            low_stock: lowOnly,
          });
          if (!active) return;
          setRows(res.data);
          setTrfProduct((prev) => prev || (res.data[0]?.product_id ? String(res.data[0].product_id) : ""));
        } else if (subTab === "transfers") {
          const [trfRes, invRes] = await Promise.all([api.transfers(), api.inventory()]);
          if (!active) return;
          setTransfers(trfRes.data);
          setRows((prev) => (prev.length === 0 ? invRes.data : prev));
          setTrfProduct((prev) => prev || (invRes.data[0]?.product_id ? String(invRes.data[0].product_id) : ""));
        } else {
          const res = await api.movements(storeId || undefined);
          if (!active) return;
          setMovements(res.data);
        }
      } catch (err) {
        if (!active) return;
        setMessage({
          tone: "err",
          text: err instanceof ApiError ? err.message : "Failed to fetch inventory data.",
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, [subTab, storeId, search, lowOnly]);

  const submitAdjustment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!adjustTarget) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await api.adjustInventory({
        store_id: adjustTarget.store_id,
        product_id: adjustTarget.product_id,
        direction: adjDirection,
        quantity: adjQty,
        notes: adjNotes.trim() || "Mobile stock adjustment",
      });
      setMessage({ tone: "ok", text: res.message });
      setAdjustTarget(null);
      setAdjQty(1);
      setAdjNotes("");
      await loadData();
    } catch (err) {
      setMessage({
        tone: "err",
        text: err instanceof ApiError ? err.message : "Adjustment failed.",
      });
    } finally {
      setSaving(false);
    }
  };

  const submitTransfer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fromStore || !toStore || !trfProduct) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await api.createTransfer({
        from_store_id: Number(fromStore),
        to_store_id: Number(toStore),
        notes: trfNotes.trim() || undefined,
        items: [{ product_id: Number(trfProduct), quantity: trfQty }],
      });
      setMessage({ tone: "ok", text: res.message });
      setTrfQty(1);
      setTrfNotes("");
      await loadData();
    } catch (err) {
      setMessage({
        tone: "err",
        text: err instanceof ApiError ? err.message : "Transfer failed.",
      });
    } finally {
      setSaving(false);
    }
  };

  const uniqueProducts = Array.from(
    new Map(
      rows
        .filter((r) => r.product)
        .map((r) => [r.product_id, r.product!])
    ).values()
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Inventory</h1>
          <p className="text-xs text-slate-500">Per-store stock levels, adjustments, transfers, and movement logs.</p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
          {(["stock", "transfers", "movements"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSubTab(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                subTab === tab
                  ? "bg-white text-brand-600 shadow-xs dark:bg-slate-900 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              {tab === "stock" ? "Stock" : tab === "transfers" ? "Transfers" : "Audit Log"}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${
            message.tone === "ok"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
              : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {subTab === "stock" && (
        <>
          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900/70">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, barcode, product..."
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-5 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold sm:col-span-4 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">All Branches</option>
              {user.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setLowOnly((v) => !v)}
              className={`h-10 rounded-xl border px-3 text-xs font-semibold sm:col-span-3 ${
                lowOnly
                  ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              }`}
            >
              {lowOnly ? "Low Stock Only ✓" : "Low Stock Filter"}
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            {loading && rows.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">Loading stock...</p>
            ) : rows.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">No inventory records match.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((row) => {
                  const min = row.reorder_level ?? row.product?.low_stock_threshold ?? 10;
                  const isLow = row.quantity <= min;
                  const pct = Math.max(5, Math.min(100, Math.round((row.quantity / Math.max(1, min * 2.5)) * 100)));

                  return (
                    <div key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {row.store?.code}
                          </span>
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                            {row.product?.name}
                          </p>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">{row.product?.sku}</p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full ${isLow ? "bg-rose-500" : "bg-emerald-500"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span
                            className={`text-xs font-bold tabular-nums ${
                              isLow ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"
                            }`}
                          >
                            {row.quantity} {row.product?.unit}
                          </span>
                          <span className="text-[10px] text-slate-400">min {min}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setAdjustTarget(row);
                          setAdjDirection("in");
                          setAdjQty(1);
                          setAdjNotes("");
                        }}
                        className="shrink-0 rounded-xl bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300"
                      >
                        Adjust
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {subTab === "transfers" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-5">
            <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">New Branch Transfer</h2>
            {user.stores.length < 2 ? (
              <p className="text-xs text-amber-600">Need access to at least 2 branches to transfer stock.</p>
            ) : (
              <form onSubmit={submitTransfer} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">From</label>
                    <select
                      value={fromStore}
                      onChange={(e) => setFromStore(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      {user.stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">To</label>
                    <select
                      value={toStore}
                      onChange={(e) => setToStore(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      {user.stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">Product</label>
                  <select
                    value={trfProduct}
                    onChange={(e) => setTrfProduct(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {uniqueProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">Qty</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={trfQty}
                      onChange={(e) => setTrfQty(Number(e.target.value))}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-right text-xs font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">Notes</label>
                    <input
                      type="text"
                      value={trfNotes}
                      onChange={(e) => setTrfNotes(e.target.value)}
                      placeholder="Optional dispatch note"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 w-full rounded-xl bg-brand-500 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-55"
                >
                  {saving ? "Transferring..." : "Complete Stock Transfer"}
                </button>
              </form>
            )}
          </div>

          <div className="space-y-2.5 lg:col-span-7">
            {transfers.map((trf) => (
              <div
                key={trf.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    {trf.transfer_number}
                  </span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    {trf.from_store?.code} → {trf.to_store?.code}
                  </span>
                </div>
                <p className="mt-1 text-[11px] tabular-nums text-slate-500">
                  {formatDateTime(trf.transferred_at)} · {trf.user?.name}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {trf.items?.map((i) => (
                    <span
                      key={i.id}
                      className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {i.product?.name} ×{i.quantity}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "movements" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {movements.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {m.store?.code}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{m.product?.name}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {movementLabel(m.type)} · {m.user?.name} · {formatDateTime(m.created_at)}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <span
                    className={`inline-block rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${
                      m.quantity_change > 0
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                    }`}
                  >
                    {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                  </span>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {m.quantity_before} → {m.quantity_after}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setAdjustTarget(null)}
        >
          <form
            onSubmit={submitAdjustment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Adjust Stock</h3>
              <p className="text-xs text-slate-500">
                {adjustTarget.product?.name} · {adjustTarget.store?.code} (Current: {adjustTarget.quantity})
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setAdjDirection("in")}
                className={`rounded-lg py-2 text-xs font-bold ${
                  adjDirection === "in" ? "bg-emerald-600 text-white" : "text-slate-600 dark:text-slate-300"
                }`}
              >
                + Stock In
              </button>
              <button
                type="button"
                onClick={() => setAdjDirection("out")}
                className={`rounded-lg py-2 text-xs font-bold ${
                  adjDirection === "out" ? "bg-rose-600 text-white" : "text-slate-600 dark:text-slate-300"
                }`}
              >
                − Stock Out
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">Quantity *</label>
              <input
                type="number"
                min={1}
                required
                value={adjQty}
                onChange={(e) => setAdjQty(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">Audit Notes *</label>
              <input
                type="text"
                required
                value={adjNotes}
                onChange={(e) => setAdjNotes(e.target.value)}
                placeholder="Reason for adjustment..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="h-10 flex-1 rounded-xl bg-brand-500 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-55"
              >
                {saving ? "Saving..." : "Apply"}
              </button>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
