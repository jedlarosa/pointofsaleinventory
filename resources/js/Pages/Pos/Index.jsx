import { useMemo, useRef, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { CARD_CLASS, INPUT_CLASS, SELECT_CLASS, formatCurrency } from '../../lib/format';

export default function PosIndex({ stores, selectedStoreId, products, categories, paymentMethods, posSettings }) {
  const { flash, errors } = usePage().props;
  const currency = posSettings?.currency_symbol || '₱';
  const allowNegative = Boolean(posSettings?.allow_negative_stock);
  const vatEnabled = Boolean(posSettings?.vat_enabled);
  const vatRate = Number(posSettings?.vat_rate ?? 12);
  const vatInclusive = Boolean(posSettings?.vat_inclusive);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [discountType, setDiscountType] = useState('fixed');
  const [discountValue, setDiscountValue] = useState(0);
  const [notes, setNotes] = useState('');
  const [scanNotice, setScanNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const defaultMethodId = paymentMethods[0]?.id ? String(paymentMethods[0].id) : '';
  const [payments, setPayments] = useState([
    { payment_method_id: defaultMethodId, amount: '', reference_number: '' },
  ]);

  const searchInputRef = useRef(null);

  const handleStoreChange = (newStoreId) => {
    setCart([]);
    router.get('/pos', { store_id: newStoreId }, { preserveScroll: true });
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    return products.filter((p) => {
      if (categoryId && String(p.category_id) !== String(categoryId)) {
        return false;
      }
      if (!q) {
        return true;
      }

      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
      );
    });
  }, [products, search, categoryId]);

  const addToCart = (product) => {
    setScanNotice('');

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      const nextQty = existing ? existing.quantity + 1 : 1;

      if (!allowNegative && nextQty > product.stock) {
        setScanNotice(`Insufficient stock for ${product.name} (Available: ${product.stock}).`);

        return prev;
      }

      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id ? { ...item, quantity: nextQty } : item,
        );
      }

      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          unit_price: Number(product.selling_price),
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
  };

  const handleBarcodeKeyDown = (event) => {
    if (event.key !== 'Enter') {
      return;
    }

    const q = search.trim().toLowerCase();
    if (!q) {
      return;
    }

    const exact = products.find(
      (p) => (p.barcode && p.barcode.toLowerCase() === q) || p.sku.toLowerCase() === q,
    );

    if (exact) {
      event.preventDefault();
      addToCart(exact);
      setSearch('');
      setScanNotice(`Added "${exact.name}" to cart.`);
    } else if (filteredProducts.length === 1) {
      event.preventDefault();
      addToCart(filteredProducts[0]);
      setSearch('');
      setScanNotice(`Added "${filteredProducts[0].name}" to cart.`);
    }
  };

  const updateCartQty = (productId, nextQty) => {
    const qty = Number(nextQty);
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.product_id !== productId));

      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) {
          return item;
        }
        if (!allowNegative && qty > item.stock) {
          setScanNotice(`Max available stock for ${item.name} is ${item.stock}.`);

          return { ...item, quantity: item.stock };
        }

        return { ...item, quantity: qty };
      }),
    );
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
    [cart],
  );

  const discountAmount = useMemo(() => {
    const val = Math.max(0, Number(discountValue) || 0);
    if (discountType === 'percent') {
      return Math.round(subtotal * (Math.min(val, 100) / 100) * 100) / 100;
    }

    return Math.min(val, subtotal);
  }, [subtotal, discountType, discountValue]);

  const netAmount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const taxAmount = useMemo(() => {
    if (!vatEnabled || vatRate <= 0) {
      return 0;
    }
    if (vatInclusive) {
      return Math.round((netAmount - netAmount / (1 + vatRate / 100)) * 100) / 100;
    }

    return Math.round(netAmount * (vatRate / 100) * 100) / 100;
  }, [netAmount, vatEnabled, vatRate, vatInclusive]);

  const totalAmount = useMemo(() => {
    if (vatEnabled && !vatInclusive) {
      return Math.round((netAmount + taxAmount) * 100) / 100;
    }

    return netAmount;
  }, [netAmount, taxAmount, vatEnabled, vatInclusive]);

  const totalPaid = useMemo(
    () => payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [payments],
  );

  const changeAmount = Math.max(0, Math.round((totalPaid - totalAmount) * 100) / 100);
  const balanceDue = Math.max(0, Math.round((totalAmount - totalPaid) * 100) / 100);

  const setExactPayment = () => {
    setPayments((prev) => {
      const first = prev[0] || { payment_method_id: defaultMethodId, amount: '', reference_number: '' };

      return [{ ...first, amount: totalAmount.toFixed(2) }];
    });
  };

  const setQuickCash = (amount) => {
    setPayments((prev) => {
      const first = prev[0] || { payment_method_id: defaultMethodId, amount: '', reference_number: '' };

      return [{ ...first, amount: Number(amount).toFixed(2) }];
    });
  };

  const addPaymentSplit = () => {
    const remaining = Math.max(0, totalAmount - totalPaid);
    setPayments((prev) => [
      ...prev,
      {
        payment_method_id: paymentMethods[1]?.id ? String(paymentMethods[1].id) : defaultMethodId,
        amount: remaining > 0 ? remaining.toFixed(2) : '',
        reference_number: '',
      },
    ]);
  };

  const updatePaymentRow = (idx, field, value) => {
    setPayments((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const removePaymentRow = (idx) => {
    if (payments.length <= 1) {
      return;
    }
    setPayments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCheckout = (event) => {
    event.preventDefault();
    if (cart.length === 0 || !selectedStoreId) {
      return;
    }

    const validPayments = payments
      .filter((p) => Number(p.amount) > 0)
      .map((p) => ({
        payment_method_id: Number(p.payment_method_id),
        amount: Number(p.amount),
        reference_number: p.reference_number || null,
      }));

    if (validPayments.length === 0) {
      setScanNotice('Enter a payment amount or click "Exact" before completing checkout.');

      return;
    }

    setSubmitting(true);
    router.post(
      '/pos/checkout',
      {
        store_id: selectedStoreId,
        customer_name: customerName || null,
        discount_type: discountType,
        discount_value: Number(discountValue) || 0,
        notes: notes || null,
        items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          discount_amount: 0,
        })),
        payments: validPayments,
      },
      {
        onFinish: () => setSubmitting(false),
      },
    );
  };

  return (
    <AuthenticatedLayout>
      <Head title="Point of Sale (POS)" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-5">
          <FlashMessage message={flash?.success} error={flash?.error} />

          {Object.keys(errors || {}).length > 0 && (
            <div className="mb-4 rounded-xl border border-error-200 bg-error-50 p-3.5 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
              {Object.values(errors).map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

          {stores.length === 0 ? (
            <div className={CARD_CLASS}>
              <p className="text-center text-sm text-gray-600 dark:text-gray-300">
                No active stores are assigned to your account. Contact an administrator to assign a branch.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* LEFT: Product Scanner & Catalog */}
              <div className="space-y-4 xl:col-span-7">
                <div className={CARD_CLASS}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="sm:w-64">
                      <select
                        aria-label="Active POS store"
                        value={selectedStoreId ?? ''}
                        onChange={(e) => handleStoreChange(e.target.value)}
                        className={`${SELECT_CLASS} font-semibold`}
                      >
                        {stores.map((store) => (
                          <option key={store.id} value={store.id}>
                            {store.code} — {store.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex-1">
                      <input
                        ref={searchInputRef}
                        type="text"
                        autoFocus
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={handleBarcodeKeyDown}
                        placeholder="Scan barcode or search product name / SKU (Press Enter)..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  {scanNotice && (
                    <p className="mt-2.5 text-xs font-medium text-brand-600 dark:text-brand-400">{scanNotice}</p>
                  )}

                  {/* Category Pills */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCategoryId('')}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        categoryId === ''
                          ? 'bg-brand-500 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      All ({products.length})
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(String(cat.id))}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          String(categoryId) === String(cat.id)
                            ? 'bg-brand-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Product Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredProducts.length === 0 && (
                    <div className="col-span-full rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700">
                      No matching products found.
                    </div>
                  )}

                  {filteredProducts.map((product) => {
                    const outOfStock = !allowNegative && product.stock <= 0;
                    const lowStock = product.stock > 0 && product.stock <= product.low_stock_threshold;

                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(product)}
                        className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                          outOfStock
                            ? 'cursor-not-allowed border-gray-200 bg-gray-50 opacity-55 dark:border-gray-800 dark:bg-gray-900/30'
                            : 'border-gray-200 bg-white hover:border-brand-400 hover:shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] dark:hover:border-brand-500'
                        }`}
                      >
                        <div>
                          <div className="mb-2 flex items-start justify-between gap-2">
                            <span className="truncate rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                              {product.sku}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                outOfStock
                                  ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400'
                                  : lowStock
                                    ? 'bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-400'
                                    : 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400'
                              }`}
                            >
                              {product.stock} {product.unit}
                            </span>
                          </div>
                          <p className="line-clamp-2 text-sm font-semibold text-gray-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-gray-400">{product.category_name}</p>
                        </div>

                        <p className="mt-3 text-base font-bold text-brand-600 dark:text-brand-400">
                          {formatCurrency(product.selling_price, currency)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: Shopping Cart & Payment Checkout */}
              <div className="xl:col-span-5">
                <form onSubmit={handleCheckout} className={`${CARD_CLASS} sticky top-24 space-y-4`}>
                  <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">Current Cart</h3>
                      <p className="text-xs text-gray-500">
                        {cart.reduce((sum, i) => sum + i.quantity, 0)} item(s)
                      </p>
                    </div>
                    {cart.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCart([])}
                        className="text-xs font-medium text-error-600 hover:underline"
                      >
                        Clear Cart
                      </button>
                    )}
                  </div>

                  {/* Cart Items */}
                  <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                    {cart.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400 dark:border-gray-800">
                        Scan a barcode or tap products to add to cart
                      </div>
                    ) : (
                      cart.map((item) => (
                        <div
                          key={item.product_id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 p-2.5 dark:border-gray-800"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">
                              {item.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatCurrency(item.unit_price, currency)} × {item.quantity}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product_id, item.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-300 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateCartQty(item.product_id, e.target.value)}
                              className="h-7 w-12 rounded-md border border-gray-300 bg-transparent text-center text-xs font-semibold text-gray-900 dark:border-gray-700 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product_id, item.quantity + 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-300 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200"
                            >
                              +
                            </button>
                          </div>

                          <div className="w-20 text-right text-sm font-bold text-gray-900 dark:text-white">
                            {formatCurrency(item.unit_price * item.quantity, currency)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Customer & Discount */}
                  <div className="grid grid-cols-1 gap-3 border-t border-gray-200 pt-3 sm:grid-cols-12 dark:border-gray-800">
                    <div className="sm:col-span-6">
                      <label className="mb-1 block text-xs font-medium text-gray-500">Customer Name (Optional)</label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Walk-in Customer"
                        className="h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-medium text-gray-500">Discount Type</label>
                      <select
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value)}
                        className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option value="fixed">Fixed ({currency})</option>
                        <option value="percent">Percent (%)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-medium text-gray-500">Discount</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Totals Summary */}
                  <div className="space-y-1.5 rounded-xl bg-gray-50 p-3.5 text-sm dark:bg-gray-900/60">
                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>Subtotal</span>
                      <span>{formatCurrency(subtotal, currency)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-error-600 dark:text-error-400">
                        <span>Discount</span>
                        <span>-{formatCurrency(discountAmount, currency)}</span>
                      </div>
                    )}
                    {vatEnabled && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>
                          VAT ({vatRate}% {vatInclusive ? 'Inclusive' : 'Exclusive'})
                        </span>
                        <span>{formatCurrency(taxAmount, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-gray-200 pt-2 text-lg font-extrabold text-gray-900 dark:border-gray-700 dark:text-white">
                      <span>TOTAL DUE</span>
                      <span className="text-brand-600 dark:text-brand-400">
                        {formatCurrency(totalAmount, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Methods (Cash, GCash, Maya, Split) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Payment Method(s)
                      </span>
                      <button
                        type="button"
                        onClick={addPaymentSplit}
                        className="text-xs font-semibold text-brand-500 hover:underline"
                      >
                        + Split Payment
                      </button>
                    </div>

                    {/* Quick Cash Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={setExactPayment}
                        className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-400"
                      >
                        Exact ({formatCurrency(totalAmount, currency)})
                      </button>
                      {[100, 200, 500, 1000].map((bill) => (
                        <button
                          key={bill}
                          type="button"
                          onClick={() => setQuickCash(bill)}
                          className="rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          {currency}
                          {bill}
                        </button>
                      ))}
                    </div>

                    {payments.map((row, idx) => {
                      const methodObj = paymentMethods.find((m) => String(m.id) === String(row.payment_method_id));

                      return (
                        <div
                          key={idx}
                          className="space-y-2 rounded-xl border border-gray-200 p-2.5 dark:border-gray-800"
                        >
                          <div className="flex items-center gap-2">
                            <select
                              value={row.payment_method_id}
                              onChange={(e) => updatePaymentRow(idx, 'payment_method_id', e.target.value)}
                              className="h-9 flex-1 rounded-lg border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            >
                              {paymentMethods.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>

                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Amount"
                              value={row.amount}
                              onChange={(e) => updatePaymentRow(idx, 'amount', e.target.value)}
                              className="h-9 w-28 rounded-lg border border-gray-300 bg-white px-2.5 text-right text-xs font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />

                            {payments.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePaymentRow(idx)}
                                className="h-9 rounded-lg border border-error-400 px-2 text-xs text-error-600"
                              >
                                ×
                              </button>
                            )}
                          </div>

                          {methodObj?.requires_reference && (
                            <input
                              type="text"
                              value={row.reference_number}
                              onChange={(e) => updatePaymentRow(idx, 'reference_number', e.target.value)}
                              placeholder={`${methodObj.name} Reference / Approval #`}
                              className="h-8 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                          )}
                        </div>
                      );
                    })}

                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-gray-500">Tendered: {formatCurrency(totalPaid, currency)}</span>
                      {balanceDue > 0 ? (
                        <span className="text-error-600">Balance Due: {formatCurrency(balanceDue, currency)}</span>
                      ) : (
                        <span className="text-success-600">Change: {formatCurrency(changeAmount, currency)}</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional sale note..."
                      className="h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || cart.length === 0 || balanceDue > 0.009}
                    className="w-full rounded-xl bg-brand-500 py-3.5 text-sm font-bold text-white shadow-theme-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting
                      ? 'Completing Sale...'
                      : `Complete Sale & Print Receipt (${formatCurrency(totalAmount, currency)})`}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
