export function formatCurrency(amount, symbol = '₱') {
  const numeric = Number(amount ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const formatted = new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));

  return `${safe < 0 ? '-' : ''}${symbol}${formatted}`;
}

export function formatDate(value) {
  if (!value) {
    return '-';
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
    return '-';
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

export const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  cashier: 'Cashier',
  inventory_staff: 'Inventory Staff',
};

export function roleBadgeClass(role) {
  switch (role) {
    case 'admin':
      return 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400';
    case 'manager':
      return 'bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15 dark:text-blue-light-400';
    case 'cashier':
      return 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400';
    case 'inventory_staff':
      return 'bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-400';
    default:
      return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
  }
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'completed':
    case 'received':
    case 'active':
      return 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400';
    case 'ordered':
    case 'partial':
    case 'pending':
      return 'bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-400';
    case 'voided':
    case 'refunded':
    case 'cancelled':
    case 'inactive':
      return 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400';
    default:
      return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
  }
}

export function movementTypeLabel(type) {
  const labels = {
    initial_stock: 'Initial Stock',
    sale: 'POS Sale',
    sale_void: 'Sale Void',
    sale_refund: 'Sale Refund',
    purchase_receive: 'Purchase Receive',
    adjustment_in: 'Adjustment (+)',
    adjustment_out: 'Adjustment (-)',
    transfer_out: 'Transfer Out',
    transfer_in: 'Transfer In',
  };

  return labels[type] ?? type;
}

export const INPUT_CLASS =
  'h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800';

export const SELECT_CLASS =
  'h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800';

export const LABEL_CLASS = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';

export const CARD_CLASS =
  'rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6';
