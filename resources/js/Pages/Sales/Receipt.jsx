import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { IconPos, IconPrinter } from '../../Components/Icons';
import { BTN_PRIMARY, BTN_SECONDARY, formatCurrency, formatDateTime } from '../../lib/format';

export default function SaleReceipt({ sale, receiptSettings }) {
  const { flash } = usePage().props;
  const currency = receiptSettings?.currency_symbol || '₱';

  const vatableSales =
    Number(sale.tax_rate) > 0
      ? Number(sale.total_amount) - Number(sale.tax_amount)
      : Number(sale.total_amount);

  return (
    <AuthenticatedLayout>
      <Head title={`Receipt ${sale.transaction_number}`} />

      <style>{`
        @media print {
          header, aside, .no-print { display: none !important; }
          body, main, .pos-surface { background: #fff !important; padding: 0 !important; margin: 0 !important; }
          .receipt-paper { box-shadow: none !important; border: none !important; max-width: 80mm !important; margin: 0 auto !important; padding: 0 !important; color: #000 !important; }
          .receipt-zig-bottom { display: none !important; }
        }
      `}</style>

      <main className="pos-surface min-h-[calc(100vh-70px)] py-6">
        <div className="mx-auto max-w-2xl px-4">
          <div className="no-print mb-6">
            <FlashMessage message={flash?.success} error={flash?.error} />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-2">
                <Link href="/pos" className={BTN_PRIMARY}>
                  <IconPos className="h-4 w-4" />
                  New Sale
                </Link>
                <Link href={`/sales/${sale.id}`} className={BTN_SECONDARY}>
                  Transaction Details
                </Link>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10.5 items-center gap-2 rounded-xl bg-gray-900 px-4 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
              >
                <IconPrinter className="h-4 w-4" />
                Print Receipt
              </button>
            </div>
          </div>

          {/* Realistic Thermal Receipt Paper */}
          <div className="mx-auto max-w-[390px] drop-shadow-[0_18px_30px_rgba(16,24,40,0.12)]">
            <div className="receipt-paper rounded-t-2xl border border-b-0 border-gray-200 bg-white px-6 pb-8 pt-7 font-mono text-xs text-gray-900">
              <div className="border-b border-dashed border-gray-300 pb-4 text-center">
                <h1 className="text-base font-extrabold uppercase tracking-wider text-gray-950">
                  {receiptSettings?.business_name || 'CyberWrath Retail POS'}
                </h1>
                <p className="mt-1 text-[11px] font-semibold text-gray-700">
                  {sale.store?.name} ({sale.store?.code})
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-gray-500">
                  {sale.store?.address || receiptSettings?.business_address}
                </p>
                {(sale.store?.phone || receiptSettings?.business_phone) && (
                  <p className="text-[11px] text-gray-500">
                    Tel: {sale.store?.phone || receiptSettings?.business_phone}
                  </p>
                )}
                {receiptSettings?.business_tin && (
                  <p className="text-[11px] text-gray-500">VAT REG TIN: {receiptSettings.business_tin}</p>
                )}
                {receiptSettings?.receipt_header && (
                  <p className="mt-3 inline-block rounded bg-gray-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-800">
                    {receiptSettings.receipt_header}
                  </p>
                )}
              </div>

              <div className="space-y-1 border-b border-dashed border-gray-300 py-3.5 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-gray-500">RECEIPT #</span>
                  <span className="font-bold text-gray-950">{sale.transaction_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">DATE / TIME</span>
                  <span>{formatDateTime(sale.sold_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">CASHIER</span>
                  <span>{sale.user?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">CUSTOMER</span>
                  <span>{sale.customer_name || 'Walk-in'}</span>
                </div>
                {sale.status !== 'completed' && (
                  <div className="mt-2 rounded-md border border-error-300 bg-error-50 py-1 text-center font-bold uppercase tracking-widest text-error-700">
                    *** {sale.status} ***
                  </div>
                )}
              </div>

              {/* Line Items */}
              <div className="border-b border-dashed border-gray-300 py-3.5 tabular-nums">
                <div className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  <span>Description</span>
                  <span>Amount</span>
                </div>
                <div className="space-y-2.5">
                  {sale.items?.map((item) => (
                    <div key={item.id}>
                      <p className="font-semibold text-gray-900">{item.product_name}</p>
                      <div className="flex justify-between text-[11px] text-gray-500">
                        <span>
                          {item.quantity} × {formatCurrency(item.unit_price, currency)}
                        </span>
                        <span className="font-bold text-gray-900">
                          {formatCurrency(item.line_total, currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* VAT & Totals */}
              <div className="space-y-1.5 border-b border-dashed border-gray-300 py-3.5 tabular-nums">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(sale.subtotal, currency)}</span>
                </div>
                {Number(sale.discount_amount) > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>Discount</span>
                    <span>−{formatCurrency(sale.discount_amount, currency)}</span>
                  </div>
                )}
                {Number(sale.tax_rate) > 0 && (
                  <>
                    <div className="flex justify-between text-[11px] text-gray-500">
                      <span>VATable Sales</span>
                      <span>{formatCurrency(vatableSales, currency)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-gray-500">
                      <span>VAT ({sale.tax_rate}%)</span>
                      <span>{formatCurrency(sale.tax_amount, currency)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-extrabold text-gray-950">
                  <span>TOTAL</span>
                  <span>{formatCurrency(sale.total_amount, currency)}</span>
                </div>
              </div>

              {/* Payments */}
              <div className="space-y-1.5 border-b border-dashed border-gray-300 py-3.5 tabular-nums">
                {sale.payments?.map((p) => (
                  <div key={p.id}>
                    <div className="flex justify-between">
                      <span className="uppercase">{p.payment_method?.name}</span>
                      <span className="font-semibold">{formatCurrency(p.amount, currency)}</span>
                    </div>
                    {p.reference_number && (
                      <p className="text-[10px] text-gray-500">REF: {p.reference_number}</p>
                    )}
                  </div>
                ))}
                <div className="flex justify-between pt-1 font-bold text-gray-950">
                  <span>CHANGE</span>
                  <span>{formatCurrency(sale.change_amount, currency)}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-4 text-center text-[11px] text-gray-600">
                <p className="font-semibold text-gray-800">
                  {receiptSettings?.receipt_footer || 'Maraming salamat po! Demo by cyberwrath.tech'}
                </p>
                <p className="mt-2 text-[10px] tracking-wider text-gray-400">
                  {sale.transaction_number} · CYBERWRATH.TECH DEMO · PHP
                </p>
              </div>
            </div>
            <div className="receipt-zig-bottom h-3.5 w-full" />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
