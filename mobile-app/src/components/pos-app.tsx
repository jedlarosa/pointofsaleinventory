"use client";

import { useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "@/lib/api";
import { PlatformBadge } from "@/components/platform-badge";
import { ReceiptModal } from "@/components/receipt-modal";
import { LoginView } from "@/components/views/login-view";
import { DashboardView } from "@/components/views/dashboard-view";
import { PosView } from "@/components/views/pos-view";
import { SalesView } from "@/components/views/sales-view";
import { InventoryView } from "@/components/views/inventory-view";
import { MoreView } from "@/components/views/more-view";
import type { ApiUser, AppSettings, Sale } from "@/lib/types";

type TabKey = "dashboard" | "pos" | "sales" | "inventory" | "more";

const DEFAULT_SETTINGS: AppSettings = {
  business_name: "TindahanPH Multi-Store Retail",
  business_address: "Metro Manila, Philippines",
  business_phone: "",
  business_tin: "",
  currency_code: "PHP",
  currency_symbol: "₱",
  timezone: "Asia/Manila",
  date_format: "YYYY-MM-DD",
  vat_enabled: true,
  vat_rate: 12,
  vat_inclusive: true,
  allow_negative_stock: false,
  receipt_header: "OFFICIAL SALES RECEIPT",
  receipt_footer: "Maraming salamat po!",
};

export function PosApp() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [isDark, setIsDark] = useState(() =>
    typeof window !== "undefined" && window.localStorage.getItem("tindahanph_theme") === "dark"
  );
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [salesRefreshTick, setSalesRefreshTick] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      Promise.resolve().then(() => {
        if (active) setBooting(false);
      });
      return () => {
        active = false;
      };
    }

    api
      .me()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setSettings(res.settings);
        setActiveTab(res.user.role === "cashier" ? "pos" : "dashboard");
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("tindahanph_theme", next ? "dark" : "light");
      return next;
    });
  };

  const handleAuthenticated = (data: { user: ApiUser; settings: AppSettings }) => {
    setUser(data.user);
    setSettings(data.settings);
    setActiveTab(data.user.role === "cashier" ? "pos" : "dashboard");
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setReceiptSale(null);
  };

  if (booting) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-brand-500 text-lg font-black text-white">
            ₱
          </div>
          <p className="text-xs font-semibold text-slate-500">Connecting to TindahanPH API...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onAuthenticated={handleAuthenticated} />;
  }

  const canUsePos = ["admin", "manager", "cashier"].includes(user.role);
  const canUseInventory = ["admin", "manager", "inventory_staff"].includes(user.role);

  const navItems: Array<{ key: TabKey; label: string; badge?: string }> = [
    { key: "dashboard", label: "Dashboard" },
    ...(canUsePos ? [{ key: "pos" as const, label: "POS" }] : []),
    ...(canUsePos ? [{ key: "sales" as const, label: "Sales" }] : []),
    ...(canUseInventory ? [{ key: "inventory" as const, label: "Inventory" }] : []),
    { key: "more", label: "More" },
  ];

  return (
    <div className="safe-area flex min-h-screen flex-1 flex-col bg-slate-50 dark:bg-slate-950 lg:flex-row">
      {/* Desktop / Electron Sidebar Rail */}
      <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200/90 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div>
          <div className="mb-6 flex items-center gap-2.5 px-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-sm font-black text-white">
              ₱
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {settings.business_name}
              </p>
              <p className="text-[11px] text-slate-500">{user.role_label}</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="h-2 w-2 rounded-full bg-brand-500" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <PlatformBadge />
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{user.name}</p>
              <p className="truncate font-mono text-[10px] text-slate-500">@{user.username}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
            >
              Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top App Bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/90 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 lg:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-xs font-black text-white lg:hidden">
              ₱
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white lg:hidden">
                {settings.business_name}
              </p>
              <p className="hidden text-xs font-semibold text-slate-500 lg:block">
                Connected · {user.stores.map((s) => s.code).join(", ") || "All Branches"} · {settings.currency_code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {isDark ? "Light" : "Dark"}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-24 lg:p-6 lg:pb-8">
          {activeTab === "dashboard" && (
            <DashboardView
              user={user}
              settings={settings}
              onOpenPos={() => setActiveTab("pos")}
              onSelectSale={(sale) => setReceiptSale(sale)}
            />
          )}
          {activeTab === "pos" && canUsePos && (
            <PosView
              onSaleCompleted={(sale, latestSettings) => {
                setSettings(latestSettings);
                setReceiptSale(sale);
                setSalesRefreshTick((n) => n + 1);
              }}
            />
          )}
          {activeTab === "sales" && canUsePos && (
            <SalesView
              user={user}
              settings={settings}
              refreshTick={salesRefreshTick}
              onSelectSale={(sale) => setReceiptSale(sale)}
            />
          )}
          {activeTab === "inventory" && canUseInventory && <InventoryView user={user} />}
          {activeTab === "more" && (
            <MoreView
              user={user}
              settings={settings}
              isDark={isDark}
              onToggleTheme={toggleTheme}
              onSettingsUpdated={setSettings}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Capacitor / Narrow Screens) */}
      <nav className="no-print safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pt-2 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        {navItems.map((item) => {
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                active ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <span
                className={`h-1 w-6 rounded-full ${active ? "bg-brand-500" : "bg-transparent"}`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Thermal Receipt & Void/Refund Modal */}
      <ReceiptModal
        sale={receiptSale}
        settings={settings}
        canVoid={user.can_void_sales}
        onClose={() => setReceiptSale(null)}
        onSaleUpdated={(updated) => {
          setReceiptSale(updated);
          setSalesRefreshTick((n) => n + 1);
        }}
      />
    </div>
  );
}
