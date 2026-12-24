import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { IconPrinter } from '../../Components/Icons';
import { formatCurrency, formatDateTime } from '../../lib/format';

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
          body, main { background: #fff !important; padding: 0 !important; margin: 0 !important; }
          .receipt-paper { box-shadow: none !important; border: none !important; max-width: 80mm !important; margin: 0 auto !important; padding: 0 !important; color: #000 !important; }
        }
      `}</style>

      <main>
        <div className="mx-auto max-w-2xl p-4 md:p-6">
          <div className="no-print mb-5">
            <FlashMessage message={flash?.success} error={flash?.error} />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link
                  href="/pos"
                  className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
                >
                  ← New Sale (POS)
                </Link>
                <Link
                  href={`/sales/${sale.id}`}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                >
                  Transaction Details
                </Link>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
              >
                <IconPrinter />
                Print Receipt
              </button>
            </div>
          </div>

          {/* Printable Receipt Paper */}
          <div className="receipt-paper mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 font-mono text-xs text-gray-900 shadow-theme-md">
            <div className="border-b border-dashed border-gray-400 pb-4 text-center">
              <h1 className="text-base font-bold uppercase tracking-wide">
                {receiptSettings?.business_name || 'TindahanPH Multi-Store Retail'}
              </h1>
              <p className="mt-1 text-[11px] text-gray-600">
                {sale.store?.name} ({sale.store?.code})
              </p>
              <p className="text-[11px] text-gray-600">{sale.store?.address || receiptSettings?.business_address}</p>
              {(sale.store?.phone || receiptSettings?.business_phone) && (
                <p className="text-[11px] text-gray-600">
                  Tel: {sale.store?.phone || receiptSettings?.business_phone}
                </p>
              )}
              {receiptSettings?.business_tin && (
                <p className="text-[11px] text-gray-600">TIN: {receiptSettings.business_tin}</p>
              )}
              {receiptSettings?.receipt_header && (
                <p className="mt-2 font-bold uppercase">{receiptSettings.receipt_header}</p>
              )}
            </div>

            <div className="space-y-1 border-b border-dashed border-gray-400 py-3">
              <div className="flex justify-between">
                <span>Receipt #:</span>
                <span className="font-bold">{sale.transaction_number}</span>
              </div>
              <div className="flex justify-between">
                <span>Date / Time:</span>
                <span>{formatDateTime(sale.sold_at)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cashier:</span>
                <span>{sale.user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Customer:</span>
                <span>{sale.customer_name || 'Walk-in'}</span>
              </div>
              {sale.status !== 'completed' && (
                <div className="mt-1 rounded bg-error-100 py-1 text-center font-bold uppercase text-error-700">
                  *** {sale.status} ***
                </div>
              )}
            </div>

            {/* Items */}
            <div className="border-b border-dashed border-gray-400 py-3">
              <div className="mb-1.5 flex justify-between font-bold">
                <span>ITEM</span>
                <span>AMOUNT</span>
              </div>
              <div className="space-y-2">
                {sale.items?.map((item) => (
                  <div key={item.id}>
                    <p className="font-semibold">{item.product_name}</p>
                    <div className="flex justify-between text-gray-600">
                      <span>
                        {item.quantity} × {formatCurrency(item.unit_price, currency)}
                      </span>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(item.line_total, currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals & PH VAT Breakdown */}
            <div className="space-y-1 border-b border-dashed border-gray-400 py-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(sale.subtotal, currency)}</span>
              </div>
              {Number(sale.discount_amount) > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatCurrency(sale.discount_amount, currency)}</span>
                </div>
              )}
              {Number(sale.tax_rate) > 0 && (
                <>
                  <div className="flex justify-between text-gray-600">
                    <span>VATable Sales</span>
                    <span>{formatCurrency(vatableSales, currency)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>VAT ({sale.tax_rate}%)</span>
                    <span>{formatCurrency(sale.tax_amount, currency)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between pt-1.5 text-sm font-bold">
                <span>TOTAL</span>
                <span>{formatCurrency(sale.total_amount, currency)}</span>
              </div>
            </div>

            {/* Payments */}
            <div className="space-y-1 border-b border-dashed border-gray-400 py-3">
              {sale.payments?.map((p) => (
                <div key={p.id}>
                  <div className="flex justify-between">
                    <span>{p.payment_method?.name}</span>
                    <span>{formatCurrency(p.amount, currency)}</span>
                  </div>
                  {p.reference_number && (
                    <p className="text-[10px] text-gray-500">Ref: {p.reference_number}</p>
                  )}
                </div>
              ))}
              <div className="flex justify-between pt-1 font-bold">
                <span>CHANGE</span>
                <span>{formatCurrency(sale.change_amount, currency)}</span>
              </div>
            </div>

            <div className="pt-4 text-center text-[11px] text-gray-600">
              <p>{receiptSettings?.receipt_footer || 'Maraming salamat po! Please come again.'}</p>
              <p className="mt-1 text-[10px] text-gray-400">Currency: PHP · Timezone: Asia/Manila</p>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
