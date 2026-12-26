"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, getApiBaseUrl, setApiBaseUrl } from "@/lib/api";
import { getPlatform } from "@/lib/platform";
import { PlatformBadge } from "@/components/platform-badge";
import { BrandMark } from "@/components/brand-mark";
import type { ApiUser, AppSettings, HealthResponse } from "@/lib/types";

interface LoginViewProps {
  onAuthenticated: (data: { user: ApiUser; settings: AppSettings }) => void;
}

const DEMO_ACCOUNTS = [
  { label: "Admin", hint: "All stores", username: "admin", password: "admin123", dot: "bg-brand-500" },
  { label: "Manager", hint: "Makati & QC", username: "manager", password: "manager123", dot: "bg-sky-500" },
  { label: "Cashier", hint: "POS only", username: "cashier", password: "cashier123", dot: "bg-emerald-500" },
  { label: "Inventory", hint: "Stock & POs", username: "inventory", password: "inventory123", dot: "bg-amber-500" },
];

export function LoginView({ onAuthenticated }: LoginViewProps) {
  const [serverUrl, setServerUrl] = useState(() => getApiBaseUrl());
  const [editingServer, setEditingServer] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const probeHealth = useCallback(async (urlToTest: string) => {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const res = await api.health(urlToTest);
      setHealth(res);
    } catch (err) {
      setHealth(null);
      setHealthError(
        err instanceof ApiError ? err.message : `Cannot reach Laravel API at ${urlToTest}`
      );
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initial = getApiBaseUrl();
    api
      .health(initial)
      .then((res) => {
        if (!active) return;
        setHealth(res);
        setHealthError(null);
      })
      .catch((err) => {
        if (!active) return;
        setHealth(null);
        setHealthError(
          err instanceof ApiError ? err.message : `Cannot reach Laravel API at ${initial}`
        );
      })
      .finally(() => {
        if (active) setCheckingHealth(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSaveServer = async (event: React.FormEvent) => {
    event.preventDefault();
    setApiBaseUrl(serverUrl);
    setEditingServer(false);
    await probeHealth(serverUrl);
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const platform = getPlatform();
      const result = await api.login({
        username: username.trim(),
        password,
        device_name: `CyberWrath POS (${platform})`,
      });
      onAuthenticated({ user: result.user, settings: result.settings });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="safe-area flex min-h-screen flex-1 flex-col bg-slate-50 dark:bg-slate-950 lg:flex-row">
      {/* Left Sign-In Form */}
      <div className="flex flex-1 flex-col justify-between px-6 py-8 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-10 w-10 shadow-xs" />
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                {health?.app || "CyberWrath POS"}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                <a
                  href="https://cyberwrath.tech"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  cyberwrath.tech
                </a>{" "}
                · Demo Project
              </p>
            </div>
          </div>

          <PlatformBadge />
        </div>

        <div className="mx-auto my-8 w-full max-w-md space-y-6">
          {/* Live Laravel API Connection Pill */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    checkingHealth
                      ? "animate-pulse bg-amber-400"
                      : health
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {checkingHealth
                      ? "Connecting to Laravel API..."
                      : health
                        ? `Connected · ${health.app} (${health.currency_code})`
                        : "Laravel API Offline"}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {serverUrl || "http://127.0.0.1:8000"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingServer((v) => !v)}
                className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {editingServer ? "Cancel" : "Server"}
              </button>
            </div>

            {healthError && !editingServer && (
              <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                {healthError}
              </p>
            )}

            {editingServer && (
              <form onSubmit={handleSaveServer} className="mt-3 flex gap-2">
                <input
                  type="url"
                  required
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="http://127.0.0.1:8000"
                  className="h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600"
                >
                  Connect
                </button>
              </form>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sign in to POS Terminal
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Authenticates directly via Bearer token against your Laravel MySQL backend.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Username
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-hidden focus:ring-3 focus:ring-brand-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-hidden focus:ring-3 focus:ring-brand-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-11.5 w-full rounded-xl bg-brand-500 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Quick Demo Role Autofill */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Quick Demo Roles (Tap to fill)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword(acc.password);
                  }}
                  className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                    username === acc.username
                      ? "border-brand-500 bg-brand-50/70 dark:bg-brand-500/15"
                      : "border-slate-200 hover:border-brand-300 dark:border-slate-800 dark:hover:border-brand-600"
                  }`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${acc.dot}`} />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{acc.label}</p>
                    <p className="text-[11px] text-slate-500">{acc.hint}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          Demo Project by{" "}
          <a
            href="https://cyberwrath.tech"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            cyberwrath.tech
          </a>{" "}
          · PHP (₱) · Asia/Manila · Electron + Capacitor + Web
        </p>
      </div>

      {/* Right Desktop Preview Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:w-[46%]">
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(70,95,255,0.7), transparent 45%), radial-gradient(circle at 80% 80%, rgba(16,185,129,0.4), transparent 45%)",
          }}
        />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-brand-100">
            cyberwrath.tech Showcase Demo
          </span>
        </div>

        <div className="relative z-10 space-y-4">
          <h2 className="text-3xl font-bold leading-tight">
            CyberWrath POS for mobile counters, tablets, and Electron desktops.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Interactive portfolio demo built by cyberwrath.tech — connected directly to a Laravel 13
            MySQL API with role-scoped branch access, atomic inventory deductions, Cash/GCash/Maya
            checkout, and 80mm thermal receipts.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            {[
              { title: "Bearer Token Auth", desc: "SHA-256 revocable device sessions" },
              { title: "Atomic Stock Sync", desc: "POS sales & branch transfers" },
              { title: "Philippine VAT", desc: "12% VAT inclusive/exclusive" },
              { title: "Offline-Ready Export", desc: "Static bundle for Capacitor & Electron" },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">{item.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 font-mono text-xs text-white/45">
          Built by cyberwrath.tech · CyberWrath POS · Laravel 13 + Next.js 16
        </p>
      </div>
    </div>
  );
}
