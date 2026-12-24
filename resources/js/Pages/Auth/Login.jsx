import { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import GuestLayout from '../../Layouts/GuestLayout';
import { useTheme } from '../../lib/ThemeContext';
import { IconEye, IconEyeOff, IconMoon, IconSun } from '../../Components/Icons';

function GridShapes() {
  return (
    <>
      <div className="absolute right-0 top-0 -z-1 w-full max-w-[250px] xl:max-w-[450px]">
        <img src="/images/shape/grid-01.svg" alt="grid" />
      </div>
      <div className="absolute bottom-0 left-0 -z-1 w-full max-w-[250px] rotate-180 xl:max-w-[450px]">
        <img src="/images/shape/grid-01.svg" alt="grid" />
      </div>
    </>
  );
}

const demoAccounts = [
  { label: 'Admin', username: 'admin', password: 'admin123' },
  { label: 'Manager', username: 'manager', password: 'manager123' },
  { label: 'Cashier', username: 'cashier', password: 'cashier123' },
  { label: 'Inventory', username: 'inventory', password: 'inventory123' },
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

      <div className="relative z-1 bg-white p-6 dark:bg-gray-900 sm:p-0">
        <div className="relative flex min-h-screen w-full flex-col justify-center dark:bg-gray-900 sm:p-0 lg:flex-row">
          {/* Form */}
          <div className="flex w-full flex-1 flex-col lg:w-1/2">
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-2 py-8">
              <div className="mb-7">
                <div className="mb-4 flex items-center gap-3">
                  <img src="/images/logo/logo-icon.svg" alt="Logo" className="h-10 w-10" />
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {settings?.business_name || 'TindahanPH Multi-Store Retail'}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Sign in to your Multi-Store Inventory &amp; POS account
                    </p>
                  </div>
                </div>
              </div>

              {errors.username && (
                <div className="mb-4 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
                  {errors.username}
                </div>
              )}

              <form onSubmit={submit}>
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="username"
                      className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                    >
                      Username<span className="text-error-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="username"
                      name="username"
                      autoComplete="username"
                      value={data.username}
                      onChange={(event) => setData('username', event.target.value)}
                      placeholder="Enter your username"
                      className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                    >
                      Password<span className="text-error-500">*</span>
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
                        className="shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 h-11 w-full rounded-lg border border-gray-300 bg-transparent py-2.5 pl-4 pr-11 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label="Toggle password visibility"
                        className="absolute right-4 top-1/2 z-30 -translate-y-1/2 cursor-pointer text-gray-500 dark:text-gray-400"
                      >
                        {showPassword ? <IconEyeOff className="fill-current" /> : <IconEye className="fill-current" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={processing}
                      className="shadow-theme-xs flex w-full items-center justify-center rounded-lg bg-brand-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-70"
                    >
                      {processing ? 'Signing In...' : 'Sign In'}
                    </button>
                  </div>
                </div>
              </form>

              {/* Quick Demo Role Buttons */}
              <div className="mt-7 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-white/[0.03]">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Demo Role Accounts (Click to Fill)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() => fillDemo(acc)}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-xs transition hover:border-brand-400 hover:bg-brand-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-brand-500"
                    >
                      <span className="block font-semibold text-gray-800 dark:text-white">{acc.label}</span>
                      <span className="text-gray-500 dark:text-gray-400">{acc.username} / {acc.password}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Brand Panel */}
          <div className="relative hidden min-h-screen w-full items-center bg-brand-950 dark:bg-white/5 lg:grid lg:w-1/2">
            <div className="z-1 flex items-center justify-center px-10">
              <GridShapes />
              <div className="flex max-w-md flex-col items-center text-center">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/20 ring-1 ring-brand-400/30">
                  <img src="/images/logo/logo-icon.svg" alt="Logo" className="h-10 w-10" />
                </div>
                <h2 className="mb-3 text-3xl font-bold text-white">
                  Multi-Store Inventory &amp; POS
                </h2>
                <p className="mb-8 text-sm leading-relaxed text-gray-300">
                  Manage branches, track real-time per-store stock, process Cash, GCash, and Maya sales,
                  and generate PHP profit and VAT-ready reports from one clean workspace.
                </p>

                <div className="grid w-full grid-cols-2 gap-3 text-left">
                  {[
                    { title: 'Multi-Branch Stock', desc: 'Per-store quantities & instant transfers' },
                    { title: 'Fast POS Checkout', desc: 'Barcode scan, discounts & receipts' },
                    { title: 'PH Localization', desc: 'PHP (₱), Asia/Manila & 12% VAT' },
                    { title: 'Role-Based Access', desc: 'Admin, Manager, Cashier & Staff' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-white/10 bg-white/5 p-3.5"
                    >
                      <p className="text-xs font-semibold text-white">{item.title}</p>
                      <p className="mt-1 text-xs text-gray-400">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Theme Toggler */}
          <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
            <button
              type="button"
              onClick={toggle}
              aria-label="Toggle dark mode"
              className="inline-flex size-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-theme-lg transition-colors hover:bg-brand-600"
            >
              <IconSun className={`fill-current ${isDark ? 'block' : 'hidden'}`} />
              <IconMoon className={`fill-current ${isDark ? 'hidden' : 'block'}`} />
            </button>
          </div>
        </div>
      </div>
    </GuestLayout>
  );
}
