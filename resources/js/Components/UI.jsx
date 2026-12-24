import { Link } from '@inertiajs/react';
import { IconAlertTriangle, IconChevronRight, IconClose } from './Icons';
import {
  monogramTone,
  paymentBadgeClass,
  statusBadgeClass,
  statusDotClass,
} from '../lib/format';

export function PageHeader({ title, subtitle, breadcrumb, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <nav aria-label="Breadcrumb" className="mb-1.5 flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
          <Link href="/dashboard" className="transition hover:text-brand-600 dark:hover:text-brand-400">
            Dashboard
          </Link>
          {Array.isArray(breadcrumb) ? (
            breadcrumb.map((crumb, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                <IconChevronRight className="h-3.5 w-3.5 text-gray-400" />
                {crumb.href ? (
                  <Link href={crumb.href} className="transition hover:text-brand-600 dark:hover:text-brand-400">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-gray-700 dark:text-gray-200">{crumb.label}</span>
                )}
              </span>
            ))
          ) : (
            <>
              <IconChevronRight className="h-3.5 w-3.5 text-gray-400" />
              <span className="text-gray-700 dark:text-gray-200">{breadcrumb || title}</span>
            </>
          )}
        </nav>

        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

const STAT_ACCENTS = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-400 dark:ring-brand-500/20',
  success: 'bg-success-50 text-success-600 ring-success-100 dark:bg-success-500/15 dark:text-success-400 dark:ring-success-500/20',
  info: 'bg-blue-light-50 text-blue-light-600 ring-blue-light-100 dark:bg-blue-light-500/15 dark:text-blue-light-400 dark:ring-blue-light-500/20',
  warning: 'bg-warning-50 text-warning-600 ring-warning-100 dark:bg-warning-500/15 dark:text-warning-400 dark:ring-warning-500/20',
  error: 'bg-error-50 text-error-600 ring-error-100 dark:bg-error-500/15 dark:text-error-400 dark:ring-error-500/20',
};

export function StatCard({ icon, label, value, meta, accent = 'brand', danger = false, href, linkLabel }) {
  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-gray-200/90 bg-white p-5 shadow-theme-xs transition hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900/50 dark:hover:border-gray-700">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ring-inset ${
            STAT_ACCENTS[accent] ?? STAT_ACCENTS.brand
          }`}
        >
          {icon}
        </div>
        {danger && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-error-50 px-2.5 py-0.5 text-[11px] font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error-500" />
            Action needed
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <p
          className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${
            danger ? 'text-error-600 dark:text-error-400' : 'text-gray-900 dark:text-white'
          }`}
        >
          {value}
        </p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          {meta && <span className="text-xs text-gray-500 dark:text-gray-400">{meta}</span>}
          {href && (
            <Link
              href={href}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              {linkLabel || 'View →'}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
        status,
      )}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass(status)}`} />
      {label ?? status}
    </span>
  );
}

export function PaymentBadge({ name, code }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${paymentBadgeClass(
        code || name,
      )}`}
    >
      {name}
    </span>
  );
}

export function StockLevelBar({ quantity, threshold = 10, unit = '' }) {
  const qty = Number(quantity ?? 0);
  const min = Math.max(1, Number(threshold ?? 10));
  const target = min * 2.5;
  const pct = Math.max(4, Math.min(100, Math.round((qty / target) * 100)));

  const isCritical = qty <= 0;
  const isLow = qty > 0 && qty <= min;

  const barColor = isCritical
    ? 'bg-error-500'
    : isLow
      ? 'bg-warning-500'
      : 'bg-success-500';

  const textColor = isCritical
    ? 'text-error-600 dark:text-error-400'
    : isLow
      ? 'text-warning-700 dark:text-warning-400'
      : 'text-gray-900 dark:text-white';

  return (
    <div className="min-w-[110px]">
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs tabular-nums">
        <span className={`font-bold ${textColor}`}>
          {qty} {unit}
        </span>
        <span className="text-[11px] text-gray-400">min {min}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${qty <= 0 ? 4 : pct}%` }} />
      </div>
    </div>
  );
}

export function ToggleSwitch({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-gray-200/80 bg-white p-3.5 transition hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900/40 dark:hover:border-gray-700">
      <div className="min-w-0">
        <span className="block text-sm font-medium text-gray-800 dark:text-white/90">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}

export function Avatar({ name, image, size = 'md' }) {
  const sizeClass = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-xs',
    lg: 'h-12 w-12 text-sm',
  }[size];

  if (image) {
    return (
      <img
        src={`/storage/${image}`}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full border border-gray-200 object-cover dark:border-gray-700`}
      />
    );
  }

  const initials = String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <div
      className={`${sizeClass} ${monogramTone(name)} flex shrink-0 items-center justify-center rounded-full font-bold`}
    >
      {initials || 'U'}
    </div>
  );
}

export function ProductThumb({ name, image, size = 'md' }) {
  const sizeClass = {
    sm: 'h-9 w-9 text-[11px]',
    md: 'h-11 w-11 text-xs',
    lg: 'h-14 w-14 text-sm',
  }[size];

  if (image) {
    return (
      <img
        src={`/storage/${image}`}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-xl border border-gray-200 object-cover dark:border-gray-700`}
      />
    );
  }

  const initials = String(name || 'PR')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

  return (
    <div
      className={`${sizeClass} ${monogramTone(name)} flex shrink-0 items-center justify-center rounded-xl font-bold tracking-tight`}
    >
      {initials || 'PR'}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && (
        <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          {icon}
        </div>
      )}
      <h4 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h4>
      {description && <p className="mt-1 max-w-sm text-xs text-gray-500 dark:text-gray-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function FormErrors({ errors }) {
  const list = Object.values(errors || {}).filter(Boolean);
  if (list.length === 0) {
    return null;
  }

  return (
    <div className="mb-5 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300">
      <div className="flex items-start gap-2.5">
        <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error-600 dark:text-error-400" />
        <ul className="list-disc space-y-1 pl-4">
          {list.map((err, idx) => (
            <li key={idx}>{err}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onConfirm,
  onCancel,
}) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-999999 flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                tone === 'danger'
                  ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400'
                  : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
              }`}
            >
              <IconAlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
              tone === 'danger'
                ? 'bg-error-600 hover:bg-error-700'
                : 'bg-brand-500 hover:bg-brand-600'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
