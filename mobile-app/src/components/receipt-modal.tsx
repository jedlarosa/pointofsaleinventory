"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatCurrency, formatDateTime, paymentPillClass, statusPillClass } from "@/lib/format";
import type { AppSettings, Sale } from "@/lib/types";

interface ReceiptModalProps {
  sale: Sale | null;
  settings: AppSettings;
  canVoid: boolean;
  onClose: () => void;
  onSaleUpdated?: (sale: Sale) => void;
}

export function ReceiptModal({
  sale,
  settings,
  canVoid,
  onClose,
  onSaleUpdated,
}: ReceiptModalProps) {
  const [actionMode, setActionMode] = useState<"void" | "refund" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sale) {
    return null;
  }

  const currency = settings.currency_symbol || "₱";
  const vatable =
    Number(sale.tax_rate) > 0
      ? Number(sale.total_amount) - Number(sale.tax_amount)
      : Number(sale.total_amount);

  const handleAction = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!actionMode || !reason.trim()) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res =
        actionMode === "void"
          ? await api.voidSale(sale.id, reason.trim())
          : await api.refundSale(sale.id, reason.trim());
      setActionMode(null);
      setReason("");
      onSaleUpdated?.(res.sale);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update transaction.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
              {sale.transaction_number}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusPillClass(sale.status)}`}>
              {sale.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>

        {/* Thermal Receipt Paper */}
        <div className="drop-shadow-xl">
          <div className="print-receipt rounded-t-2xl border border-b-0 border-slate-200 bg-white px-6 pb-7 pt-6 font-mono text-xs text-slate-900">
            <div className="border-b border-dashed border-slate-300 pb-4 text-center">
              <p className="text-sm font-extrabold uppercase tracking-wider">
                {settings.business_name}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-700">
                {sale.store?.name} ({sale.store?.code})
              </p>
              <p className="text-[10px] text-slate-500">
                {sale.store?.address || settings.business_address}
              </p>
              {settings.business_tin && (
                <p className="text-[10px] text-slate-500">VAT REG TIN: {settings.business_tin}</p>
              )}
              {settings.receipt_header && (
                <p className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  {settings.receipt_header}
                </p>
              )}
            </div>

            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">RECEIPT #</span>
                <span className="font-bold">{sale.transaction_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">DATE</span>
                <span>{formatDateTime(sale.sold_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">CASHIER</span>
                <span>{sale.user?.name ?? "Staff"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">CUSTOMER</span>
                <span>{sale.customer_name || "Walk-in"}</span>
              </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-slate-300 py-3 tabular-nums">
              {sale.items?.map((item) => (
                <div key={item.id}>
                  <p className="font-semibold text-slate-900">{item.product_name}</p>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>
                      {item.quantity} × {formatCurrency(item.unit_price, currency)}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(item.line_total, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(sale.subtotal, currency)}</span>
              </div>
              {Number(sale.discount_amount) > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount</span>
                  <span>−{formatCurrency(sale.discount_amount, currency)}</span>
                </div>
              )}
              {Number(sale.tax_rate) > 0 && (
                <>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>VATable Sales</span>
                    <span>{formatCurrency(vatable, currency)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>VAT ({sale.tax_rate}%)</span>
                    <span>{formatCurrency(sale.tax_amount, currency)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold">
                <span>TOTAL</span>
                <span>{formatCurrency(sale.total_amount, currency)}</span>
              </div>
            </div>

            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 tabular-nums">
              {sale.payments?.map((p) => (
                <div key={p.id}>
                  <div className="flex items-center justify-between">
                    <span className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold ${paymentPillClass(p.payment_method?.code || p.payment_method?.name)}`}>
                      {p.payment_method?.name}
                    </span>
                    <span className="font-semibold">{formatCurrency(p.amount, currency)}</span>
                  </div>
                  {p.reference_number && (
                    <p className="mt-0.5 text-[10px] text-slate-500">REF: {p.reference_number}</p>
                  )}
                </div>
              ))}
              <div className="flex justify-between pt-1 font-bold">
                <span>CHANGE</span>
                <span>{formatCurrency(sale.change_amount, currency)}</span>
              </div>
            </div>

            <p className="pt-3 text-center text-[11px] text-slate-600">
              {settings.receipt_footer || "Maraming salamat po! Demo by cyberwrath.tech"}
            </p>
            <p className="mt-1 text-center text-[10px] font-semibold tracking-wider text-slate-400">
              CYBERWRATH.TECH DEMO · PHP · ASIA/MANILA
            </p>
          </div>
          <div className="receipt-zig-bottom h-3 w-full" />
        </div>

        {/* Void / Refund Manager Controls */}
        {canVoid && sale.status === "completed" && (
          <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900">
            {error && (
              <p className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                {error}
              </p>
            )}
            {!actionMode ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">Authorized Actions</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActionMode("void")}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                  >
                    Void Sale
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionMode("refund")}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    Refund
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAction} className="space-y-2.5">
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  Confirm {actionMode} — stock will automatically be restored.
                </p>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason..."
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-55"
                  >
                    {busy ? "Processing..." : `Confirm ${actionMode}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionMode(null)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
