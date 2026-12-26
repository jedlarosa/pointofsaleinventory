import { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import GuestLayout from '../../Layouts/GuestLayout';
import { useTheme } from '../../lib/ThemeContext';
import {
  IconArrowRight,
  IconBrandMark,
  IconEye,
  IconEyeOff,
  IconMoon,
  IconShield,
  IconSun,
} from '../../Components/Icons';
import { INPUT_CLASS, LABEL_CLASS } from '../../lib/format';

const demoAccounts = [
  { label: 'Admin', role: 'Full access', username: 'admin', password: 'admin123', dot: 'bg-brand-500' },
  { label: 'Manager', role: 'Makati & QC', username: 'manager', password: 'manager123', dot: 'bg-blue-light-500' },
  { label: 'Cashier', role: 'POS terminal', username: 'cashier', password: 'cashier123', dot: 'bg-success-500' },
  { label: 'Inventory', role: 'Stock & POs', username: 'inventory', password: 'inventory123', dot: 'bg-warning-500' },
];

export default function Login() {
  const { settings } = usePage().props;
  const { isDark, toggle } = useTheme();
  const [showPassword, setShowPassword] = useState(false);

  const { data, setData, post, processing, errors, reset } = useForm({
    username: '',
    password: '',
  });

  const submit = (event) => {
    event.preventDefault();

    post('/login', {
      onFinish: () => reset('password'),
    });
  };

  const fillDemo = (account) => {
    setData({
      username: account.username,
      password: account.password,
    });
  };

  return (
    <GuestLayout>
      <Head title="Sign In" />

      <div className="relative min-h-screen bg-white dark:bg-gray-950">
        <div className="flex min-h-screen w-full flex-col lg:flex-row">
          {/* Left Sign-In Column */}
          <div className="flex w-full flex-1 flex-col justify-between px-6 py-8 sm:px-10 lg:w-[48%] lg:px-16">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconBrandMark className="h-9 w-9" />
                <div>
                  <span className="block text-sm font-bold tracking-tight text-gray-900 dark:text-white">
                    {settings?.business_name || 'CyberWrath Retail POS'}
                  </span>
                  <span className="block font-mono text-[11px] font-semibold text-brand-600 dark:text-brand-400">
                    cyberwrath.tech · Demo Project
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={toggle}
                aria-label="Toggle dark mode"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
              >
                <IconSun className={`hidden h-4.5 w-4.5 fill-current ${isDark ? 'block' : ''}`} />
                <IconMoon className={`h-4.5 w-4.5 fill-current ${isDark ? 'hidden' : ''}`} />
              </button>
            </div>

            <div className="mx-auto my-10 w-full max-w-[410px]">
              <div className="mb-7">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Welcome back
                </h1>
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  Sign in with your branch credentials to access POS, inventory, and reports.
                </p>
              </div>

              {errors.username && (
                <div className="mb-5 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm font-medium text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300">
                  {errors.username}
                </div>
              )}

              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label htmlFor="username" className={LABEL_CLASS}>
                    Username
                  </label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    autoComplete="username"
                    value={data.username}
                    onChange={(event) => setData('username', event.target.value)}
                    placeholder="Enter username (e.g. admin)"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="password" className={LABEL_CLASS}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      name="password"
                      id="password"
                      autoComplete="current-password"
                      value={data.password}
                      onChange={(event) => setData('password', event.target.value)}
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      className={`${INPUT_CLASS} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      {showPassword ? <IconEyeOff className="fill-current" /> : <IconEye className="fill-current" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="mt-2 inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white shadow-theme-sm transition hover:bg-brand-600 active:scale-[0.99] disabled:opacity-65"
                >
                  <span>{processing ? 'Signing in...' : 'Sign In to Workspace'}</span>
                  <IconArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Demo Role Selector */}
              <div className="mt-8 rounded-2xl border border-gray-200/90 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-900/60">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Quick Demo Personas
                  </span>
                  <span className="text-[11px] text-gray-400">Click to autofill</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {demoAccounts.map((acc) => {
                    const selected = data.username === acc.username;

                    return (
                      <button
                        key={acc.username}
                        type="button"
                        onClick={() => fillDemo(acc)}
                        className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? 'border-brand-500 bg-brand-50/70 dark:border-brand-500 dark:bg-brand-500/15'
                            : 'border-gray-200 bg-white hover:border-brand-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-brand-600'
                        }`}
                      >
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${acc.dot}`} />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900 dark:text-white">{acc.label}</p>
                          <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">{acc.role}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>PHP (₱) · Asia/Manila · BIR VAT Ready</span>
              <a
                href="https://cyberwrath.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                cyberwrath.tech
              </a>
            </div>
          </div>

          {/* Right Architectural Product Showcase */}
          <div className="relative hidden overflow-hidden bg-brand-950 p-12 lg:flex lg:w-[52%] lg:flex-col lg:justify-between">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 20% 20%, rgba(70,95,255,0.65), transparent 45%), radial-gradient(circle at 80% 80%, rgba(18,183,106,0.35), transparent 45%)',
              }}
            />
            <div className="pointer-events-none absolute right-0 top-0 w-96 opacity-40">
              <img src="/images/shape/grid-01.svg" alt="" />
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-brand-200 backdrop-blur-sm">
                <IconShield className="h-3.5 w-3.5 text-success-400" />
                cyberwrath.tech Showcase Demo
              </span>
              <span className="font-mono text-xs text-white/55">CyberWrath POS · PH</span>
            </div>

            {/* Stylized Live Terminal & Multi-Branch Preview */}
            <div className="relative z-10 mx-auto my-auto w-full max-w-lg space-y-5">
              <div>
                <h2 className="text-3xl font-bold leading-tight tracking-tight text-white">
                  One calm command center for every branch, cashier, and shelf.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-gray-300">
                  Track stock independently per store, check out Cash, GCash, and Maya sales in seconds,
                  and export audit-ready Philippine VAT &amp; profit reports.
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.06] p-5 backdrop-blur-md">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">
                      Branch Network Snapshot
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-white tabular-nums">₱148,920.00</p>
                  </div>
                  <span className="rounded-full bg-success-500/20 px-2.5 py-1 text-xs font-semibold text-success-300">
                    3 Branches Synced
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    { code: 'MKT-01', name: 'Makati Flagship', rev: '₱68,450.00', pct: '84%', bar: 'bg-brand-400' },
                    { code: 'QCT-02', name: 'Quezon City North', rev: '₱46,120.00', pct: '62%', bar: 'bg-blue-light-400' },
                    { code: 'CEB-03', name: 'Cebu IT Park', rev: '₱34,350.00', pct: '48%', bar: 'bg-success-400' },
                  ].map((b) => (
                    <div key={b.code}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-gray-200">
                          <span className="mr-2 font-mono text-[10px] text-white/50">{b.code}</span>
                          {b.name}
                        </span>
                        <span className="font-semibold text-white tabular-nums">{b.rev}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className={`h-full rounded-full ${b.bar}`} style={{ width: b.pct }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5 text-[11px]">
                  <span className="rounded-md bg-white/10 px-2 py-1 font-medium text-gray-200">Cash</span>
                  <span className="rounded-md bg-blue-light-500/20 px-2 py-1 font-medium text-blue-light-200">GCash</span>
                  <span className="rounded-md bg-success-500/20 px-2 py-1 font-medium text-success-200">Maya</span>
                  <span className="rounded-md bg-brand-500/25 px-2 py-1 font-medium text-brand-200">Split Tender</span>
                  <span className="ml-auto font-mono text-white/50">12% VAT Incl.</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-white/55">
              <span>Built by cyberwrath.tech · Portfolio Demo</span>
              <span>Web + Electron Desktop + Capacitor Mobile</span>
            </div>
          </div>
        </div>
      </div>
    </GuestLayout>
  );
}
