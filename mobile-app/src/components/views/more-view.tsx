"use client";

import { useEffect, useState } from "react";
import { api, ApiError, getApiBaseUrl, setApiBaseUrl } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { PlatformBadge } from "@/components/platform-badge";
import type {
  ApiUser,
  AppSettings,
  ProductCatalogItem,
  ReportResponse,
  StoreSummary,
} from "@/lib/types";

interface MoreViewProps {
  user: ApiUser;
  settings: AppSettings;
  isDark: boolean;
  onToggleTheme: () => void;
  onSettingsUpdated: (settings: AppSettings) => void;
  onLogout: () => void;
}

export function MoreView({
  user,
  settings,
  isDark,
  onToggleTheme,
  onSettingsUpdated,
  onLogout,
}: MoreViewProps) {
  const canSeeCatalog = ["admin", "manager", "inventory_staff"].includes(user.role);
  const canSeeMgmt = ["admin", "manager"].includes(user.role);

  const [section, setSection] = useState<"reports" | "products" | "stores" | "settings">(
    canSeeMgmt ? "reports" : canSeeCatalog ? "products" : "settings"
  );

  const [report, setReport] = useState<ReportResponse | null>(null);
  const [products, setProducts] = useState<ProductCatalogItem[]>([]);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [serverUrl, setServerUrl] = useState(() => getApiBaseUrl());
  const [bizName, setBizName] = useState(settings.business_name);
  const [bizTin, setBizTin] = useState(settings.business_tin);
  const [vatRate, setVatRate] = useState(settings.vat_rate);
  const [vatEnabled, setVatEnabled] = useState(settings.vat_enabled);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const currency = settings.currency_symbol || "₱";

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        if (section === "reports" && canSeeMgmt) {
          const data = await api.reports();
          if (active) setReport(data);
        } else if (section === "products" && canSeeCatalog) {
          const res = await api.products(productSearch.trim() || undefined);
          if (active) setProducts(res.data);
        } else if (section === "stores" && canSeeMgmt) {
          const res = await api.stores();
          if (active) setStores(res.stores);
        }
      } catch (err) {
        if (active) {
          setStatusMsg(err instanceof ApiError ? err.message : "Unable to load section.");
        }
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, [section, canSeeMgmt, canSeeCatalog, productSearch]);

  const handleTestServer = async (event: React.FormEvent) => {
    event.preventDefault();
    setApiBaseUrl(serverUrl);
    try {
      const h = await api.health(serverUrl);
      setStatusMsg(`Connected to ${h.app} (${h.currency_code} · ${h.timezone}).`);
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.message : "Connection failed.");
    }
  };

  const handleSaveAdminSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const res = await api.updateSettings({
        business_name: bizName,
        business_address: settings.business_address,
        business_phone: settings.business_phone,
        business_tin: bizTin,
        vat_enabled: vatEnabled,
        vat_rate: vatRate,
        vat_inclusive: settings.vat_inclusive,
        allow_negative_stock: settings.allow_negative_stock,
        receipt_header: settings.receipt_header,
        receipt_footer: settings.receipt_footer,
      });
      onSettingsUpdated(res.settings);
      setStatusMsg("Laravel server settings updated.");
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.message : "Failed to save settings.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Workspace &amp; Settings</h1>
          <p className="text-xs text-slate-500">Reports, catalog, branch summary, and API connection controls.</p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
          {canSeeMgmt && (
            <button
              type="button"
              onClick={() => setSection("reports")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                section === "reports"
                  ? "bg-white text-brand-600 shadow-xs dark:bg-slate-900 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Reports
            </button>
          )}
          {canSeeCatalog && (
            <button
              type="button"
              onClick={() => setSection("products")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                section === "products"
                  ? "bg-white text-brand-600 shadow-xs dark:bg-slate-900 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Products
            </button>
          )}
          {canSeeMgmt && (
            <button
              type="button"
              onClick={() => setSection("stores")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                section === "stores"
                  ? "bg-white text-brand-600 shadow-xs dark:bg-slate-900 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Branches
            </button>
          )}
          <button
            type="button"
            onClick={() => setSection("settings")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              section === "settings"
                ? "bg-white text-brand-600 shadow-xs dark:bg-slate-900 dark:text-brand-400"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Settings
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs font-semibold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300">
          {statusMsg}
        </div>
      )}

      {/* Reports */}
      {section === "reports" && report && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "30-Day Revenue", value: formatCurrency(report.summary.total_revenue, currency) },
              { label: "COGS", value: formatCurrency(report.summary.total_cogs, currency) },
              { label: "Gross Profit", value: formatCurrency(report.summary.gross_profit, currency), green: true },
              { label: "Gross Margin", value: `${report.summary.margin_percent}%`, green: true },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
              >
                <p className="text-[11px] font-semibold uppercase text-slate-500">{item.label}</p>
                <p
                  className={`mt-1.5 text-lg font-extrabold tabular-nums ${
                    item.green ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-white"
                  }`}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Best-Selling Products</h2>
            <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {report.best_sellers.map((b, idx) => (
                <div key={b.product_id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="mr-2 font-mono font-bold text-slate-400">#{idx + 1}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{b.product_name}</span>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="mr-3 font-semibold text-slate-500">{b.units_sold} sold</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatCurrency(b.revenue, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Products */}
      {section === "products" && (
        <div className="space-y-3">
          <input
            type="text"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Filter catalog by name, SKU, barcode..."
            className="h-10.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:max-w-sm"
          />

          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {products.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">{p.name}</p>
                    <p className="font-mono text-[10px] text-slate-400">
                      {p.sku} {p.barcode ? `· ${p.barcode}` : ""} · {p.category?.name || "General"}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.inventories?.map((inv) => (
                        <span
                          key={inv.id}
                          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {inv.store?.code}:{inv.quantity}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-extrabold text-brand-600 dark:text-brand-400">
                      {formatCurrency(p.selling_price, currency)}
                    </p>
                    <p className="text-[10px] text-slate-400">Cost {formatCurrency(p.purchase_price, currency)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stores */}
      {section === "stores" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <span className="font-mono text-[11px] font-bold text-brand-600 dark:text-brand-400">{s.code}</span>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{s.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{s.address}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs tabular-nums dark:bg-slate-950/60">
                <div>
                  <p className="text-[10px] text-slate-400">Sales</p>
                  <p className="font-bold">{formatCurrency(s.total_sales_amount ?? 0, currency)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Units</p>
                  <p className="font-bold">{Number(s.total_stock_units ?? 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Staff</p>
                  <p className="font-bold">{s.users_count ?? 0}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Settings */}
      {section === "settings" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Device &amp; Laravel API</h2>
              <PlatformBadge />
            </div>

            <form onSubmit={handleTestServer} className="space-y-2.5">
              <label className="block text-[11px] font-semibold uppercase text-slate-500">
                Laravel API Base URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  required
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-500 px-3.5 text-xs font-semibold text-white hover:bg-brand-600"
                >
                  Save &amp; Ping
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Appearance</p>
                <p className="text-[11px] text-slate-500">Currently in {isDark ? "Dark" : "Light"} mode</p>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Switch to {isDark ? "Light" : "Dark"}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {user.name} (@{user.username})
                </p>
                <p className="text-[11px] text-slate-500">
                  {user.role_label} · {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Sign Out
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-brand-200/80 bg-brand-50/60 p-3 dark:border-brand-500/25 dark:bg-brand-500/10">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  CyberWrath POS · Demo Project
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Interactive multi-store POS &amp; inventory showcase by cyberwrath.tech
                </p>
              </div>
              <a
                href="https://cyberwrath.tech"
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
              >
                cyberwrath.tech ↗
              </a>
            </div>
          </div>

          {user.can_manage_settings && (
            <form
              onSubmit={handleSaveAdminSettings}
              className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Philippine Business &amp; VAT Settings (Admin)
              </h2>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">Business Name</label>
                <input
                  type="text"
                  required
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">BIR TIN</label>
                  <input
                    type="text"
                    value={bizTin}
                    onChange={(e) => setBizTin(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">VAT Rate (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={vatRate}
                    onChange={(e) => setVatRate(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={vatEnabled}
                  onChange={(e) => setVatEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-500"
                />
                Enable VAT calculation on POS checkout
              </label>

              <button
                type="submit"
                className="h-10 rounded-xl bg-brand-500 px-4 text-xs font-bold text-white hover:bg-brand-600"
              >
                Update Server Settings
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
