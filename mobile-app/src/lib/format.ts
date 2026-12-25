export function formatCurrency(amount: number | string | null | undefined, symbol = "₱"): string {
  const numeric = Number(amount ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const formatted = new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));

  return `${safe < 0 ? "-" : ""}${symbol}${formatted}`;
}

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
}

export function movementLabel(type: string): string {
  const map: Record<string, string> = {
    initial_stock: "Opening Stock",
    sale: "POS Sale",
    sale_void: "Sale Void",
    sale_refund: "Sale Refund",
    purchase_receive: "PO Receive",
    adjustment_in: "Stock In (+)",
    adjustment_out: "Stock Out (−)",
    transfer_out: "Transfer Out",
    transfer_in: "Transfer In",
  };
  return map[type] ?? type;
}

export function statusPillClass(status: string): string {
  switch (status) {
    case "completed":
    case "received":
    case "active":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30";
    case "ordered":
    case "partial":
      return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30";
    case "voided":
    case "refunded":
    case "cancelled":
    case "inactive":
      return "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30";
    default:
      return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
  }
}

export function paymentPillClass(codeOrName = ""): string {
  const key = codeOrName.toLowerCase();
  if (key.includes("gcash")) {
    return "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30";
  }
  if (key.includes("maya")) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30";
  }
  if (key.includes("card")) {
    return "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30";
  }
  return "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
}
