import { useMemo, useRef, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { EmptyState, FormErrors, ProductThumb } from '../../Components/UI';
import {
  IconBarcode,
  IconCash,
  IconCheck,
  IconCreditCard,
  IconPlus,
  IconPrinter,
  IconShoppingCart,
  IconSmartphone,
  IconStore,
  IconTrash,
} from '../../Components/Icons';
import { CARD_CLASS, INPUT_CLASS, SELECT_CLASS, formatCurrency } from '../../lib/format';

function paymentIcon(code) {
  const key = String(code ?? '').toLowerCase();
  if (key.includes('cash')) {
    return <IconCash className="h-4 w-4" />;
  }
  if (key.includes('gcash') || key.includes('maya')) {
    return <IconSmartphone className="h-4 w-4" />;
  }

  return <IconCreditCard className="h-4 w-4" />;
}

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
  const [scanNotice, setScanNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultMethodId = paymentMethods[0]?.id ? String(paymentMethods[0].id) : '';
  const [payments, setPayments] = useState([
    { payment_method_id: defaultMethodId, amount: '', reference_number: '' },
  ]);

  const searchInputRef = useRef(null);

  const cartQtyById = useMemo(
    () => Object.fromEntries(cart.map((item) => [item.product_id, item.quantity])),
    [cart],
  );

  const handleStoreChange = (newStoreId) => {
    setCart([]);
    setScanNotice(null);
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
    setScanNotice(null);

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      const nextQty = existing ? existing.quantity + 1 : 1;

      if (!allowNegative && nextQty > product.stock) {
        setScanNotice({
          tone: 'error',
          text: `Insufficient stock for ${product.name} (Available: ${product.stock}).`,
        });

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
          image: product.image,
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
      setScanNotice({ tone: 'success', text: `Scanned & added "${exact.name}" to cart.` });
    } else if (filteredProducts.length === 1) {
      event.preventDefault();
      addToCart(filteredProducts[0]);
      setSearch('');
      setScanNotice({ tone: 'success', text: `Added "${filteredProducts[0].name}" to cart.` });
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
          setScanNotice({
            tone: 'error',
            text: `Max available stock for ${item.name} is ${item.stock}.`,
          });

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

  const selectPrimaryMethod = (methodId) => {
    setPayments((prev) => {
      const first = prev[0] || { payment_method_id: String(methodId), amount: '', reference_number: '' };
      const nextFirst = {
        ...first,
        payment_method_id: String(methodId),
        amount: first.amount || (totalAmount > 0 ? totalAmount.toFixed(2) : ''),
      };

      return [nextFirst, ...prev.slice(1)];
    });
  };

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
      setScanNotice({ tone: 'error', text: 'Enter payment amount or tap "Exact" before completing checkout.' });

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

  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <AuthenticatedLayout>
      <Head title="Point of Sale" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-5">
          <FlashMessage message={flash?.success} error={flash?.error} />
          <FormErrors errors={errors} />

          {stores.length === 0 ? (
            <div className={CARD_CLASS}>
              <EmptyState
                icon={<IconStore className="h-5 w-5" />}
                title="No active branch assigned"
                description="Ask an administrator to assign at least one store branch to your account before processing POS sales."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* LEFT: Barcode Scanner & Visual Product Grid */}
              <div className="space-y-4 xl:col-span-7">
                <div className="rounded-2xl border border-gray-200/90 bg-white p-4 shadow-theme-xs dark:border-gray-800 dark:bg-gray-900/50">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative sm:w-64">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-500">
                        <IconStore className="h-4.5 w-4.5" />
                      </span>
                      <select
                        aria-label="Active POS store"
                        value={selectedStoreId ?? ''}
                        onChange={(e) => handleStoreChange(e.target.value)}
                        className={`${SELECT_CLASS} pl-9 font-semibold`}
                      >
                        {stores.map((store) => (
                          <option key={store.id} value={store.id}>
                            {store.code} — {store.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative flex-1">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                        <IconBarcode className="h-4.5 w-4.5" />
                      </span>
                      <input
                        ref={searchInputRef}
                        type="text"
                        autoFocus
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={handleBarcodeKeyDown}
                        placeholder="Scan barcode or search product / SKU..."
                        className={`${INPUT_CLASS} pl-10 pr-16`}
                      />
                      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-400 dark:border-gray-700 dark:bg-gray-800">
                        Enter ↵
                      </kbd>
                    </div>
                  </div>

                  {scanNotice && (
                    <div
                      className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                        scanNotice.tone === 'error'
                          ? 'bg-error-50 text-error-700 dark:bg-error-500/15 dark:text-error-300'
                          : 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300'
                      }`}
                    >
                      <IconCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>{scanNotice.text}</span>
                    </div>
                  )}

                  {/* Category Filter Pills */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCategoryId('')}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        categoryId === ''
                          ? 'bg-brand-500 text-white shadow-theme-xs'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      All Items ({products.length})
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(String(cat.id))}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          String(categoryId) === String(cat.id)
                            ? 'bg-brand-500 text-white shadow-theme-xs'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Product Tile Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredProducts.length === 0 ? (
                    <div className="col-span-full rounded-2xl border border-dashed border-gray-300 bg-white dark:border-gray-800 dark:bg-gray-900/40">
                      <EmptyState
                        icon={<IconBarcode className="h-5 w-5" />}
                        title="No matching products"
                        description="Try clearing the category filter or scanning another SKU/barcode."
                      />
                    </div>
                  ) : (
                    filteredProducts.map((product) => {
                      const outOfStock = !allowNegative && product.stock <= 0;
                      const lowStock = product.stock > 0 && product.stock <= product.low_stock_threshold;
                      const inCartQty = cartQtyById[product.id] ?? 0;

                      return (
                        <button
                          key={product.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => addToCart(product)}
                          className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition active:scale-[0.98] ${
                            outOfStock
                              ? 'cursor-not-allowed border-gray-200 bg-gray-50/70 opacity-55 dark:border-gray-800 dark:bg-gray-900/20'
                              : inCartQty > 0
                                ? 'border-brand-500 bg-brand-50/30 ring-1 ring-brand-500/40 shadow-theme-sm dark:border-brand-500 dark:bg-brand-500/10'
                                : 'border-gray-200/90 bg-white hover:border-brand-300 hover:shadow-theme-sm dark:border-gray-800 dark:bg-gray-900/50 dark:hover:border-brand-600'
                          }`}
                        >
                          {inCartQty > 0 && (
                            <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-500 px-1.5 font-mono text-[11px] font-bold text-white shadow-theme-sm">
                              ×{inCartQty}
                            </span>
                          )}

                          <div>
                            <div className="mb-3 flex items-start justify-between gap-2">
                              <ProductThumb name={product.name} image={product.image} size="sm" />
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                                  outOfStock
                                    ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400'
                                    : lowStock
                                      ? 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400'
                                      : 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400'
                                }`}
                              >
                                {outOfStock ? 'Out of stock' : `${product.stock} ${product.unit}`}
                              </span>
                            </div>

                            <p className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                              {product.name}
                            </p>
                            <p className="mt-1 truncate font-mono text-[10px] text-gray-400">
                              {product.sku} · {product.category_name}
                            </p>
                          </div>

                          <div className="mt-3.5 flex items-center justify-between border-t border-gray-100 pt-2.5 dark:border-gray-800/80">
                            <span className="text-base font-bold text-gray-900 tabular-nums dark:text-white">
                              {formatCurrency(product.selling_price, currency)}
                            </span>
                            {!outOfStock && (
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white dark:bg-brand-500/15 dark:text-brand-400">
                                <IconPlus className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* RIGHT: Modern Register Terminal */}
              <div className="xl:col-span-5">
                <form
                  onSubmit={handleCheckout}
                  className="sticky top-22 space-y-4 rounded-2xl border border-gray-200/90 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900/70"
                >
                  {/* Cart Header */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3.5 dark:border-gray-800">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                        <IconShoppingCart className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">Checkout Register</h3>
                        <p className="text-xs text-gray-500">
                          {itemCount} {itemCount === 1 ? 'unit' : 'units'} in cart
                        </p>
                      </div>
                    </div>

                    {cart.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCart([])}
                        className="rounded-lg px-2.5 py-1 text-xs font-semibold text-error-600 transition hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Cart Lines */}
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {cart.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gray-200 py-9 text-center dark:border-gray-800">
                        <IconShoppingCart className="mx-auto mb-2 h-6 w-6 text-gray-300 dark:text-gray-600" />
                        <p className="text-xs font-medium text-gray-500">Cart is empty</p>
                        <p className="mt-0.5 text-[11px] text-gray-400">
                          Tap any item tile or scan a barcode to start a sale
                        </p>
                      </div>
                    ) : (
                      cart.map((item) => (
                        <div
                          key={item.product_id}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-2.5 dark:border-gray-800 dark:bg-gray-950/50"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-gray-500 tabular-nums">
                              {formatCurrency(item.unit_price, currency)} / {item.unit}
                            </p>
                          </div>

                          <div className="flex items-center rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product_id, item.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center text-sm font-bold text-gray-600 hover:text-brand-600 dark:text-gray-300"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateCartQty(item.product_id, e.target.value)}
                              className="h-7 w-10 border-x border-gray-200 bg-transparent text-center text-xs font-bold text-gray-900 tabular-nums focus:outline-hidden dark:border-gray-700 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product_id, item.quantity + 1)}
                              className="flex h-7 w-7 items-center justify-center text-sm font-bold text-gray-600 hover:text-brand-600 dark:text-gray-300"
                            >
                              +
                            </button>
                          </div>

                          <div className="w-20 text-right text-xs font-bold text-gray-900 tabular-nums dark:text-white">
                            {formatCurrency(item.unit_price * item.quantity, currency)}
                          </div>

                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product_id, 0)}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-md p-1 text-gray-400 hover:bg-error-50 hover:text-error-600 dark:hover:bg-error-500/15"
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Customer & Discount */}
                  <div className="grid grid-cols-12 gap-2.5 border-t border-gray-100 pt-3.5 dark:border-gray-800">
                    <div className="col-span-6">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        Customer
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Walk-in Customer"
                        className="h-9.5 w-full rounded-xl border border-gray-200 bg-white px-3 text-xs text-gray-800 focus:border-brand-400 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        Disc. Type
                      </label>
                      <select
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value)}
                        className="h-9.5 w-full rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option value="fixed">{currency} Fixed</option>
                        <option value="percent">% Off</option>
                      </select>
                    </div>
                    <div className="col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        Discount
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="h-9.5 w-full rounded-xl border border-gray-200 bg-white px-2.5 text-right text-xs font-semibold tabular-nums text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* High-Contrast Totals Summary */}
                  <div className="rounded-2xl bg-gray-950 p-4 text-white dark:bg-gray-950 dark:ring-1 dark:ring-gray-800">
                    <div className="space-y-1.5 text-xs text-gray-300 tabular-nums">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatCurrency(subtotal, currency)}</span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between text-error-300">
                          <span>Discount</span>
                          <span>−{formatCurrency(discountAmount, currency)}</span>
                        </div>
                      )}
                      {vatEnabled && (
                        <div className="flex justify-between text-gray-400">
                          <span>
                            VAT ({vatRate}% {vatInclusive ? 'Incl.' : 'Excl.'})
                          </span>
                          <span>{formatCurrency(taxAmount, currency)}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                        Total Due
                      </span>
                      <span className="text-2xl font-extrabold tracking-tight text-white tabular-nums">
                        {formatCurrency(totalAmount, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Method Tiles & Tender Controls */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                        Payment Method
                      </span>
                      <button
                        type="button"
                        onClick={addPaymentSplit}
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
                      >
                        + Split Payment
                      </button>
                    </div>

                    {/* Quick Payment Method Tiles (for primary method) */}
                    {payments.length === 1 && (
                      <div className="grid grid-cols-3 gap-2">
                        {paymentMethods.map((m) => {
                          const active = String(payments[0]?.payment_method_id) === String(m.id);

                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => selectPrimaryMethod(m.id)}
                              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                                active
                                  ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-theme-xs dark:bg-brand-500/20 dark:text-brand-300'
                                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                              }`}
                            >
                              {paymentIcon(m.code)}
                              <span className="truncate">{m.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick Denomination Strip */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={setExactPayment}
                        className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
                      >
                        Exact ({formatCurrency(totalAmount, currency)})
                      </button>
                      {[100, 200, 500, 1000].map((bill) => (
                        <button
                          key={bill}
                          type="button"
                          onClick={() => setQuickCash(bill)}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold tabular-nums text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                        >
                          {currency}
                          {bill}
                        </button>
                      ))}
                    </div>

                    {/* Tender Inputs */}
                    {payments.map((row, idx) => {
                      const methodObj = paymentMethods.find((m) => String(m.id) === String(row.payment_method_id));

                      return (
                        <div
                          key={idx}
                          className="space-y-2 rounded-xl border border-gray-200/90 bg-gray-50/70 p-2.5 dark:border-gray-800 dark:bg-gray-950/40"
                        >
                          <div className="flex items-center gap-2">
                            <select
                              value={row.payment_method_id}
                              onChange={(e) => updatePaymentRow(idx, 'payment_method_id', e.target.value)}
                              className="h-9.5 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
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
                              placeholder="Amount tendered"
                              value={row.amount}
                              onChange={(e) => updatePaymentRow(idx, 'amount', e.target.value)}
                              className="h-9.5 w-32 rounded-lg border border-gray-200 bg-white px-3 text-right text-sm font-bold tabular-nums text-gray-900 focus:border-brand-400 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />

                            {payments.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePaymentRow(idx)}
                                className="flex h-9.5 w-9 items-center justify-center rounded-lg border border-error-200 text-error-600 hover:bg-error-50 dark:border-error-500/30"
                              >
                                <IconTrash className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          {methodObj?.requires_reference && (
                            <input
                              type="text"
                              value={row.reference_number}
                              onChange={(e) => updatePaymentRow(idx, 'reference_number', e.target.value)}
                              placeholder={`${methodObj.name} Reference / Approval #`}
                              className="h-8.5 w-full rounded-lg border border-gray-200 bg-white px-3 font-mono text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            />
                          )}
                        </div>
                      );
                    })}

                    {/* Balance / Change Indicator */}
                    <div
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold tabular-nums ${
                        balanceDue > 0.009
                          ? 'bg-warning-50 text-warning-800 dark:bg-warning-500/15 dark:text-warning-300'
                          : 'bg-success-50 text-success-800 dark:bg-success-500/15 dark:text-success-300'
                      }`}
                    >
                      <span>Tendered: {formatCurrency(totalPaid, currency)}</span>
                      {balanceDue > 0.009 ? (
                        <span>Balance Due: {formatCurrency(balanceDue, currency)}</span>
                      ) : (
                        <span className="text-sm font-bold">
                          Change: {formatCurrency(changeAmount, currency)}
                        </span>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional receipt note..."
                    className="h-9.5 w-full rounded-xl border border-gray-200 bg-white px-3 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />

                  <button
                    type="submit"
                    disabled={submitting || cart.length === 0 || balanceDue > 0.009}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-bold text-white shadow-theme-sm transition hover:bg-brand-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <IconPrinter className="h-4.5 w-4.5" />
                    <span>
                      {submitting
                        ? 'Processing Sale...'
                        : `Complete Sale · ${formatCurrency(totalAmount, currency)}`}
                    </span>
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
