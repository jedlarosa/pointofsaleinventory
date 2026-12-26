import { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { useTheme } from '../lib/ThemeContext';
import useClickOutside from '../lib/useClickOutside';
import { roleBadgeClass } from '../lib/format';
import { Avatar } from './UI';
import {
  IconBrandMark,
  IconChevronDown,
  IconClose,
  IconHamburger,
  IconLogout,
  IconMenuDots,
  IconMenuLines,
  IconMoon,
  IconPos,
  IconSearch,
  IconSun,
  IconUsers,
} from './Icons';

export default function Header({ sidebarToggle, onToggleSidebar }) {
  const { auth, settings } = usePage().props;
  const user = auth?.user;
  const { isDark, toggle } = useTheme();

  const [menuToggle, setMenuToggle] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const dropdownRef = useRef(null);
  const searchRef = useRef(null);

  useClickOutside(dropdownRef, () => setDropdownOpen(false), dropdownOpen);

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const canUsePos = ['admin', 'manager', 'cashier'].includes(user?.role);

  const handleGlobalSearch = (event) => {
    event.preventDefault();
    const q = searchValue.trim();
    if (!q) {
      return;
    }

    if (user?.role === 'cashier') {
      router.get('/sales', { search: q });
    } else {
      router.get('/products', { search: q });
    }
  };

  const logout = () => {
    router.post('/logout');
  };

  return (
    <header className="sticky top-0 z-99999 flex w-full border-b border-gray-200/90 bg-white/95 backdrop-blur-md dark:border-gray-800 dark:bg-gray-950/90">
      <div className="flex grow flex-col items-center justify-between lg:flex-row lg:px-6">
        <div className="flex w-full items-center justify-between gap-2 px-3 py-3 sm:gap-4 lg:justify-normal lg:px-0 lg:py-3.5">
          {/* Sidebar Toggle */}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <IconHamburger className="hidden fill-current lg:block" />
            <IconMenuLines className={`fill-current lg:hidden ${sidebarToggle ? 'hidden' : 'block'}`} />
            <IconClose className={`fill-current ${sidebarToggle ? 'block lg:hidden' : 'hidden'}`} />
          </button>

          <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
            <IconBrandMark className="h-8 w-8" />
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {settings?.business_name || 'CyberWrath POS'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuToggle((value) => !value)}
            aria-label="Toggle actions menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <IconMenuDots className="fill-current" />
          </button>

          {/* Command-style Global Search */}
          <div className="hidden lg:block">
            <form onSubmit={handleGlobalSearch}>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                  <IconSearch className="h-4.5 w-4.5 fill-current" />
                </span>
                <input
                  ref={searchRef}
                  type="text"
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder={
                    user?.role === 'cashier'
                      ? 'Find receipt number or customer...'
                      : 'Search products, SKU, or barcode...'
                  }
                  id="search-input"
                  className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2 pl-10 pr-16 text-sm text-gray-800 transition placeholder:text-gray-400 focus:border-brand-300 focus:bg-white focus:outline-hidden focus:ring-3 focus:ring-brand-500/15 xl:w-[390px] dark:border-gray-800 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-gray-500 dark:focus:border-brand-600"
                />
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-400 dark:border-gray-700 dark:bg-gray-800">
                  Ctrl K
                </kbd>
              </div>
            </form>
          </div>
        </div>

        {/* Right Utility Strip */}
        <div
          className={`w-full items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 lg:flex lg:justify-end lg:border-t-0 lg:px-0 lg:py-0 dark:border-gray-800 ${
            menuToggle ? 'flex' : 'hidden'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <a
              href="https://cyberwrath.tech"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-brand-200/80 bg-brand-50/80 px-3 py-1.5 font-mono text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100 xl:inline-flex dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              cyberwrath.tech · DEMO
            </a>

            {canUsePos && (
              <Link
                href="/pos"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white shadow-theme-xs transition hover:bg-brand-600 active:scale-[0.98]"
              >
                <IconPos className="h-4 w-4" />
                <span>Open POS</span>
              </Link>
            )}

            <button
              type="button"
              onClick={toggle}
              aria-label="Toggle dark mode"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <IconSun className={`hidden h-4.5 w-4.5 fill-current ${isDark ? 'block' : ''}`} />
              <IconMoon className={`h-4.5 w-4.5 fill-current ${isDark ? 'hidden' : ''}`} />
            </button>
          </div>

          <div className="hidden h-6 w-px bg-gray-200 lg:block dark:bg-gray-800" />

          {/* User Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((value) => !value)}
              className="flex items-center gap-2.5 rounded-xl p-1 pr-2 text-left transition hover:bg-gray-100/80 dark:hover:bg-white/5"
            >
              <Avatar name={user?.name} image={user?.profile_picture} size="sm" />

              <div className="hidden sm:block">
                <p className="text-sm font-semibold leading-tight text-gray-800 dark:text-white/90">
                  {user?.name ?? 'User'}
                </p>
                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  {user?.role_label ?? user?.role}
                </p>
              </div>

              <IconChevronDown
                className={`h-4 w-4 text-gray-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {dropdownOpen && (
              <div className="shadow-theme-lg absolute right-0 mt-2.5 flex w-[270px] flex-col rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                      {user?.name}
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleBadgeClass(user?.role)}`}>
                      {user?.role_label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                    @{user?.username} · {user?.email}
                  </p>
                  {user?.stores?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {user.stores.map((s) => (
                        <span
                          key={s.id}
                          className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-600 shadow-theme-xs dark:bg-gray-900 dark:text-gray-300"
                        >
                          {s.code}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-2 flex flex-col gap-1 border-b border-gray-100 pb-2 dark:border-gray-800">
                  <Link
                    href="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                  >
                    <IconUsers className="h-4.5 w-4.5 text-gray-400" />
                    My Profile
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="mt-2 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
                >
                  <IconLogout className="h-4.5 w-4.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
