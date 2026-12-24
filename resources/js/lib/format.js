export function formatCurrency(amount, symbol = '₱') {
  const numeric = Number(amount ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const formatted = new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));

  return `${safe < 0 ? '-' : ''}${symbol}${formatted}`;
}

export function formatCompactCurrency(amount, symbol = '₱') {
  const numeric = Number(amount ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  if (Math.abs(safe) >= 1_000_000) {
    return `${symbol}${(safe / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(safe) >= 100_000) {
    return `${symbol}${(safe / 1_000).toFixed(1)}K`;
  }

  return formatCurrency(safe, symbol);
}

export function formatDate(value) {
  if (!value) {
    return '—';
  }

  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${map.year}-${map.month}-${map.day}`;
}

export function formatDateTime(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
}

export function marginPercent(cost, price) {
  const p = Number(price ?? 0);
  const c = Number(cost ?? 0);
  if (p <= 0) {
    return 0;
  }

  return Math.round(((p - c) / p) * 1000) / 10;
}

export const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  cashier: 'Cashier',
  inventory_staff: 'Inventory Staff',
};

export function roleBadgeClass(role) {
  switch (role) {
    case 'admin':
      return 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200/80 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30';
    case 'manager':
      return 'bg-blue-light-50 text-blue-light-700 ring-1 ring-inset ring-blue-light-200/80 dark:bg-blue-light-500/15 dark:text-blue-light-300 dark:ring-blue-light-500/30';
    case 'cashier':
      return 'bg-success-50 text-success-700 ring-1 ring-inset ring-success-200/80 dark:bg-success-500/15 dark:text-success-300 dark:ring-success-500/30';
    case 'inventory_staff':
      return 'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-200/80 dark:bg-warning-500/15 dark:text-warning-300 dark:ring-warning-500/30';
    default:
      return 'bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700';
  }
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'completed':
    case 'received':
    case 'active':
    case 'healthy':
      return 'bg-success-50 text-success-700 ring-1 ring-inset ring-success-200/80 dark:bg-success-500/15 dark:text-success-400 dark:ring-success-500/30';
    case 'ordered':
    case 'partial':
    case 'pending':
    case 'warning':
      return 'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-200/80 dark:bg-warning-500/15 dark:text-warning-400 dark:ring-warning-500/30';
    case 'voided':
    case 'refunded':
    case 'cancelled':
    case 'inactive':
    case 'low':
      return 'bg-error-50 text-error-700 ring-1 ring-inset ring-error-200/80 dark:bg-error-500/15 dark:text-error-400 dark:ring-error-500/30';
    default:
      return 'bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700';
  }
}

export function statusDotClass(status) {
  switch (status) {
    case 'completed':
    case 'received':
    case 'active':
    case 'healthy':
      return 'bg-success-500';
    case 'ordered':
    case 'partial':
    case 'pending':
    case 'warning':
      return 'bg-warning-500';
    case 'voided':
    case 'refunded':
    case 'cancelled':
    case 'inactive':
    case 'low':
      return 'bg-error-500';
    default:
      return 'bg-gray-400';
  }
}

export function paymentBadgeClass(codeOrName) {
  const key = String(codeOrName ?? '').toLowerCase();
  if (key.includes('gcash')) {
    return 'bg-blue-light-50 text-blue-light-700 ring-1 ring-inset ring-blue-light-200 dark:bg-blue-light-500/15 dark:text-blue-light-300 dark:ring-blue-light-500/30';
  }
  if (key.includes('maya')) {
    return 'bg-success-50 text-success-700 ring-1 ring-inset ring-success-200 dark:bg-success-500/15 dark:text-success-300 dark:ring-success-500/30';
  }
  if (key.includes('card')) {
    return 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30';
  }
  if (key.includes('bank')) {
    return 'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-200 dark:bg-warning-500/15 dark:text-warning-300 dark:ring-warning-500/30';
  }

  return 'bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700';
}

export function movementTypeLabel(type) {
  const labels = {
    initial_stock: 'Opening Stock',
    sale: 'POS Sale',
    sale_void: 'Sale Void',
    sale_refund: 'Sale Refund',
    purchase_receive: 'PO Receive',
    adjustment_in: 'Stock In (+)',
    adjustment_out: 'Stock Out (−)',
    transfer_out: 'Transfer Out',
    transfer_in: 'Transfer In',
  };

  return labels[type] ?? type;
}

export function movementBadgeClass(type) {
  switch (type) {
    case 'sale':
    case 'adjustment_out':
    case 'transfer_out':
      return 'bg-error-50 text-error-700 ring-1 ring-inset ring-error-200/70 dark:bg-error-500/15 dark:text-error-400 dark:ring-error-500/30';
    case 'purchase_receive':
    case 'adjustment_in':
    case 'transfer_in':
    case 'initial_stock':
      return 'bg-success-50 text-success-700 ring-1 ring-inset ring-success-200/70 dark:bg-success-500/15 dark:text-success-400 dark:ring-success-500/30';
    case 'sale_void':
    case 'sale_refund':
      return 'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-200/70 dark:bg-warning-500/15 dark:text-warning-400 dark:ring-warning-500/30';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

const MONOGRAM_TONES = [
  'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  'bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-300',
  'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300',
  'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-300',
  'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
];

export function monogramTone(seed = '') {
  let hash = 0;
  const text = String(seed);
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % MONOGRAM_TONES.length;
  }

  return MONOGRAM_TONES[Math.abs(hash) % MONOGRAM_TONES.length];
}

export const INPUT_CLASS =
  'h-10.5 w-full rounded-xl border border-gray-300/90 bg-white px-3.5 py-2 text-sm text-gray-800 shadow-theme-xs transition placeholder:text-gray-400 focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-gray-500 dark:focus:border-brand-500';

export const SELECT_CLASS =
  'h-10.5 w-full rounded-xl border border-gray-300/90 bg-white px-3.5 py-2 text-sm text-gray-800 shadow-theme-xs transition focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-500';

export const TEXTAREA_CLASS =
  'w-full rounded-xl border border-gray-300/90 bg-white px-3.5 py-2.5 text-sm text-gray-800 shadow-theme-xs transition placeholder:text-gray-400 focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-gray-500 dark:focus:border-brand-500';

export const LABEL_CLASS = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400';

export const CARD_CLASS =
  'rounded-2xl border border-gray-200/90 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-gray-900/50 lg:p-6';

export const TABLE_WRAP_CLASS =
  'overflow-hidden rounded-2xl border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-transparent';

export const TH_CLASS =
  'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400';

export const BTN_PRIMARY =
  'inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white shadow-theme-xs transition hover:bg-brand-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55';

export const BTN_SECONDARY =
  'inline-flex h-10.5 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 shadow-theme-xs transition hover:bg-gray-50 hover:text-gray-900 active:scale-[0.99] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800';

export const BTN_DANGER =
  'inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-error-600 px-4 text-sm font-semibold text-white shadow-theme-xs transition hover:bg-error-700 active:scale-[0.99] disabled:opacity-55';
