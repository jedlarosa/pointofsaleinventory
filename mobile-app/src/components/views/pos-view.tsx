"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { AppSettings, PosBootstrapResponse, PosProduct, Sale } from "@/lib/types";

interface PosViewProps {
  onSaleCompleted: (sale: Sale, settings: AppSettings) => void;
}

interface CartItem {
  product_id: number;
  name: string;
  sku: string;
  unit: string;
  unit_price: number;
  stock: number;
  quantity: number;
}

interface PaymentEntry {
  payment_method_id: string;
  amount: string;
  reference_number: string;
}

export function PosView({ onSaleCompleted }: PosViewProps) {
  const [bootstrap, setBootstrap] = useState<PosBootstrapResponse | null>(null);
  const [storeId, setStoreId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [discountType, setDiscountType] = useState<"fixed" | "percent">("fixed");
  const [discountValue, setDiscountValue] = useState(0);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const loadBootstrap = useCallback(async (branchId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.posBootstrap(branchId || undefined);
      setBootstrap(data);
      if (data.selected_store_id) {
        setStoreId(String(data.selected_store_id));
      }
      if (data.payment_methods.length > 0) {
        setPayments((prev) =>
          prev.length > 0
            ? prev
            : [{ payment_method_id: String(data.payment_methods[0].id), amount: "", reference_number: "" }]
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load POS catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .posBootstrap()
      .then((data) => {
        if (!active) return;
        setBootstrap(data);
        setError(null);
        if (data.selected_store_id) {
          setStoreId(String(data.selected_store_id));
        }
        if (data.payment_methods.length > 0) {
          setPayments((prev) =>
            prev.length > 0
              ? prev
              : [{ payment_method_id: String(data.payment_methods[0].id), amount: "", reference_number: "" }]
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Unable to load POS catalog.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const settings = bootstrap?.settings;
  const currency = settings?.currency_symbol || "₱";
  const allowNegative = Boolean(settings?.allow_negative_stock);
  const vatEnabled = Boolean(settings?.vat_enabled);
  const vatRate = Number(settings?.vat_rate ?? 12);
  const vatInclusive = Boolean(settings?.vat_inclusive);

  const cartQtyMap = useMemo(
    () => Object.fromEntries(cart.map((c) => [c.product_id, c.quantity])),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (bootstrap?.products ?? []).filter((p) => {
      if (categoryId && String(p.category_id) !== categoryId) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        Boolean(p.barcode && p.barcode.toLowerCase().includes(q))
      );
    });
  }, [bootstrap?.products, search, categoryId]);

  const addToCart = (product: PosProduct) => {
    setNotice(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      const nextQty = existing ? existing.quantity + 1 : 1;
      if (!allowNegative && nextQty > product.stock) {
        setNotice({ tone: "err", text: `Insufficient stock for ${product.name} (Avail: ${product.stock}).` });
        return prev;
      }
      if (existing) {
        return prev.map((i) => (i.product_id === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          unit_price: product.selling_price,
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
  };

  const handleScanEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    const q = search.trim().toLowerCase();
    if (!q) return;

    const exact = (bootstrap?.products ?? []).find(
      (p) => (p.barcode && p.barcode.toLowerCase() === q) || p.sku.toLowerCase() === q
    );
    const target = exact ?? (filteredProducts.length === 1 ? filteredProducts[0] : null);
    if (target) {
      event.preventDefault();
      addToCart(target);
      setSearch("");
      setNotice({ tone: "ok", text: `Added "${target.name}" to cart.` });
    }
  };

  const updateQty = (productId: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product_id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => {
        if (i.product_id !== productId) return i;
        if (!allowNegative && qty > i.stock) {
          setNotice({ tone: "err", text: `Max stock for ${i.name} is ${i.stock}.` });
          return { ...i, quantity: i.stock };
        }
        return { ...i, quantity: qty };
      })
    );
  };

  const subtotal = useMemo(() => cart.reduce((s, i) => s + i.unit_price * i.quantity, 0), [cart]);
  const discountAmount = useMemo(() => {
    const v = Math.max(0, Number(discountValue) || 0);
    return discountType === "percent"
      ? Math.round(subtotal * (Math.min(v, 100) / 100) * 100) / 100
      : Math.min(v, subtotal);
  }, [subtotal, discountType, discountValue]);

  const net = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
  const taxAmount = useMemo(() => {
    if (!vatEnabled || vatRate <= 0) return 0;
    if (vatInclusive) return Math.round((net - net / (1 + vatRate / 100)) * 100) / 100;
    return Math.round(net * (vatRate / 100) * 100) / 100;
  }, [net, vatEnabled, vatRate, vatInclusive]);

  const totalAmount = vatEnabled && !vatInclusive ? Math.round((net + taxAmount) * 100) / 100 : net;
  const totalPaid = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const balanceDue = Math.max(0, Math.round((totalAmount - totalPaid) * 100) / 100);
  const changeAmount = Math.max(0, Math.round((totalPaid - totalAmount) * 100) / 100);
  const totalUnits = cart.reduce((s, i) => s + i.quantity, 0);

  const selectPrimaryMethod = (methodId: number) => {
    setPayments((prev) => {
      const first = prev[0] ?? { payment_method_id: String(methodId), amount: "", reference_number: "" };
      return [
        {
          ...first,
          payment_method_id: String(methodId),
          amount: first.amount || (totalAmount > 0 ? totalAmount.toFixed(2) : ""),
        },
        ...prev.slice(1),
      ];
    });
  };

  const setQuickAmount = (amt: number) => {
    const defaultId = bootstrap?.payment_methods[0]?.id ? String(bootstrap.payment_methods[0].id) : "";
    setPayments((prev) => {
      const first = prev[0] ?? { payment_method_id: defaultId, amount: "", reference_number: "" };
      return [{ ...first, amount: amt.toFixed(2) }];
    });
  };

  const handleCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!storeId || cart.length === 0) return;

    const validPayments = payments
      .filter((p) => Number(p.amount) > 0)
      .map((p) => ({
        payment_method_id: Number(p.payment_method_id),
        amount: Number(p.amount),
        reference_number: p.reference_number || null,
      }));

    if (validPayments.length === 0) {
      setNotice({ tone: "err", text: 'Enter payment amount or tap "Exact".' });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      const result = await api.posCheckout({
        store_id: Number(storeId),
        customer_name: customerName || null,
        discount_type: discountType,
        discount_value: Number(discountValue) || 0,
        items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        payments: validPayments,
      });

      setCart([]);
      setCustomerName("");
      setDiscountValue(0);
      setMobileCartOpen(false);
      if (bootstrap?.payment_methods[0]) {
        setPayments([
          { payment_method_id: String(bootstrap.payment_methods[0].id), amount: "", reference_number: "" },
        ]);
      }
      onSaleCompleted(result.sale, result.settings);
      void loadBootstrap(storeId);
    } catch (err) {
      setNotice({
        tone: "err",
        text: err instanceof ApiError ? err.message : "Checkout failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !bootstrap) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-32 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
        {error}
      </div>
    );
  }

  const registerContent = (
    <form onSubmit={handleCheckout} className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Checkout Register</h3>
          <p className="text-[11px] text-slate-500">{totalUnits} unit(s) in cart</p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => setCart([])}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {/* Cart Items */}
      <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
        {cart.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
            Scan a barcode or tap product tiles to add items
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.product_id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {item.name}
                </p>
                <p className="text-[11px] tabular-nums text-slate-500">
                  {formatCurrency(item.unit_price, currency)}
                </p>
              </div>
              <div className="flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => updateQty(item.product_id, item.quantity - 1)}
                  className="h-7 w-7 text-sm font-bold text-slate-600 dark:text-slate-300"
                >
                  −
                </button>
                <span className="w-7 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQty(item.product_id, item.quantity + 1)}
                  className="h-7 w-7 text-sm font-bold text-slate-600 dark:text-slate-300"
                >
                  +
                </button>
              </div>
              <span className="w-20 text-right text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(item.unit_price * item.quantity, currency)}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Customer & Discount */}
      <div className="grid grid-cols-12 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Walk-in customer"
          className="col-span-6 h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as "fixed" | "percent")}
          className="col-span-3 h-9 rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="fixed">{currency}</option>
          <option value="percent">%</option>
        </select>
        <input
          type="number"
          min={0}
          step="0.01"
          value={discountValue}
          onChange={(e) => setDiscountValue(Number(e.target.value))}
          className="col-span-3 h-9 rounded-xl border border-slate-200 bg-white px-2 text-right text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      {/* Dark Totals Box */}
      <div className="rounded-2xl bg-slate-950 p-4 text-white">
        <div className="space-y-1 text-xs text-slate-300 tabular-nums">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal, currency)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-rose-300">
              <span>Discount</span>
              <span>−{formatCurrency(discountAmount, currency)}</span>
            </div>
          )}
          {vatEnabled && (
            <div className="flex justify-between text-slate-400">
              <span>VAT ({vatRate}% {vatInclusive ? "Incl." : "Excl."})</span>
              <span>{formatCurrency(taxAmount, currency)}</span>
            </div>
          )}
        </div>
        <div className="mt-2.5 flex items-baseline justify-between border-t border-white/10 pt-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Due</span>
          <span className="text-2xl font-extrabold tabular-nums">{formatCurrency(totalAmount, currency)}</span>
        </div>
      </div>

      {/* Payment Tiles */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Payment Method
          </span>
          <button
            type="button"
            onClick={() =>
              setPayments((prev) => [
                ...prev,
                {
                  payment_method_id: String(
                    bootstrap?.payment_methods[1]?.id ?? bootstrap?.payment_methods[0]?.id ?? ""
                  ),
                  amount: balanceDue > 0 ? balanceDue.toFixed(2) : "",
                  reference_number: "",
                },
              ])
            }
            className="text-xs font-semibold text-brand-600 dark:text-brand-400"
          >
            + Split Payment
          </button>
        </div>

        {payments.length === 1 && (
          <div className="grid grid-cols-3 gap-1.5">
            {(bootstrap?.payment_methods ?? []).map((m) => {
              const active = payments[0]?.payment_method_id === String(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectPrimaryMethod(m.id)}
                  className={`truncate rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
                      : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setQuickAmount(totalAmount)}
            className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
          >
            Exact
          </button>
          {[100, 200, 500, 1000].map((bill) => (
            <button
              key={bill}
              type="button"
              onClick={() => setQuickAmount(bill)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {currency}
              {bill}
            </button>
          ))}
        </div>

        {payments.map((row, idx) => {
          const method = bootstrap?.payment_methods.find((m) => String(m.id) === row.payment_method_id);
          return (
            <div key={idx} className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex gap-2">
                <select
                  value={row.payment_method_id}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, payment_method_id: e.target.value } : p))
                    )
                  }
                  className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {(bootstrap?.payment_methods ?? []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="Amount"
                  value={row.amount}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, amount: e.target.value } : p))
                    )
                  }
                  className="h-9 w-28 rounded-lg border border-slate-200 bg-white px-2.5 text-right text-xs font-bold tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                {payments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPayments((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-lg border border-rose-200 px-2 text-xs text-rose-600"
                  >
                    ×
                  </button>
                )}
              </div>
              {method?.requires_reference && (
                <input
                  type="text"
                  value={row.reference_number}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, reference_number: e.target.value } : p))
                    )
                  }
                  placeholder={`${method.name} Reference #`}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              )}
            </div>
          );
        })}

        <div
          className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold tabular-nums ${
            balanceDue > 0.009
              ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
              : "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
          }`}
        >
          <span>Tendered: {formatCurrency(totalPaid, currency)}</span>
          {balanceDue > 0.009 ? (
            <span>Due: {formatCurrency(balanceDue, currency)}</span>
          ) : (
            <span className="font-bold">Change: {formatCurrency(changeAmount, currency)}</span>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting || cart.length === 0 || balanceDue > 0.009}
        className="h-11.5 w-full rounded-xl bg-brand-500 text-sm font-bold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {submitting ? "Completing Sale..." : `Charge ${formatCurrency(totalAmount, currency)}`}
      </button>
    </form>
  );

  return (
    <div className="grid grid-cols-1 gap-5 pb-20 lg:grid-cols-12 lg:pb-0">
      {/* Left Catalog */}
      <div className="space-y-4 lg:col-span-7">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <select
              value={storeId}
              onChange={(e) => {
                setCart([]);
                setStoreId(e.target.value);
                void loadBootstrap(e.target.value);
              }}
              className="h-10.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:w-52"
            >
              {(bootstrap?.stores ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleScanEnter}
              placeholder="Scan barcode or search product / SKU (Enter)..."
              className="h-10.5 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {notice && (
            <p
              className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                notice.tone === "err"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
              }`}
            >
              {notice.text}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryId("")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                categoryId === ""
                  ? "bg-brand-500 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              All ({bootstrap?.products.length ?? 0})
            </button>
            {(bootstrap?.categories ?? []).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(String(cat.id))}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  categoryId === String(cat.id)
                    ? "bg-brand-500 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filteredProducts.map((product) => {
            const outOfStock = !allowNegative && product.stock <= 0;
            const inCart = cartQtyMap[product.id] ?? 0;

            return (
              <button
                key={product.id}
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product)}
                className={`relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition active:scale-[0.98] ${
                  outOfStock
                    ? "cursor-not-allowed border-slate-200 bg-slate-100/60 opacity-55 dark:border-slate-800 dark:bg-slate-900/30"
                    : inCart > 0
                      ? "border-brand-500 bg-brand-50/40 ring-1 ring-brand-500/40 dark:bg-brand-500/10"
                      : "border-slate-200/90 bg-white hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900/70"
                }`}
              >
                {inCart > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-500 px-1.5 font-mono text-[11px] font-bold text-white shadow">
                    ×{inCart}
                  </span>
                )}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-1">
                    <span className="truncate font-mono text-[10px] font-semibold text-slate-400">
                      {product.sku}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                        outOfStock
                          ? "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
                          : product.stock <= product.low_stock_threshold
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      }`}
                    >
                      {product.stock} {product.unit}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 dark:text-white sm:text-sm">
                    {product.name}
                  </p>
                </div>

                <p className="mt-3 text-base font-extrabold tabular-nums text-brand-600 dark:text-brand-400">
                  {formatCurrency(product.selling_price, currency)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Sticky Register */}
      <div className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-20 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
          {registerContent}
        </div>
      </div>

      {/* Mobile Floating Cart Bar & Drawer */}
      <div className="fixed inset-x-4 bottom-20 z-30 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-brand-500 px-4 py-3.5 text-sm font-bold text-white shadow-xl"
        >
          <span>View Cart ({totalUnits})</span>
          <span className="tabular-nums">{formatCurrency(totalAmount, currency)}</span>
        </button>
      </div>

      {mobileCartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileCartOpen(false)}
        >
          <div
            className="safe-bottom max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                Close
              </button>
            </div>
            {registerContent}
          </div>
        </div>
      )}
    </div>
  );
}
