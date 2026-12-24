import { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { useTheme } from '../lib/ThemeContext';
import useClickOutside from '../lib/useClickOutside';
import { roleBadgeClass } from '../lib/format';
import {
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
    <header className="sticky top-0 z-99999 flex w-full border-gray-200 bg-white lg:border-b dark:border-gray-800 dark:bg-gray-900">
      <div className="flex grow flex-col items-center justify-between lg:flex-row lg:px-6">
        <div className="flex w-full items-center justify-between gap-2 border-b border-gray-200 px-3 py-3 sm:gap-4 lg:justify-normal lg:border-b-0 lg:px-0 lg:py-4 dark:border-gray-800">
          {/* Hamburger Toggle BTN */}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            className={`z-99999 flex h-10 w-10 items-center justify-center rounded-lg border-gray-200 text-gray-500 lg:h-11 lg:w-11 lg:border dark:border-gray-800 dark:text-gray-400 ${
              sidebarToggle ? 'bg-gray-100 dark:bg-gray-800 lg:bg-transparent dark:lg:bg-transparent' : ''
            }`}
          >
            <IconHamburger className="hidden fill-current lg:block" />
            <IconMenuLines className={`fill-current lg:hidden ${sidebarToggle ? 'hidden' : 'block'}`} />
            <IconClose className={`fill-current ${sidebarToggle ? 'block lg:hidden' : 'hidden'}`} />
          </button>

          <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
            <img className="h-8 w-8" src="/images/logo/logo-icon.svg" alt="Logo" />
            <span className="text-sm font-bold text-gray-800 dark:text-white">
              {settings?.business_name || 'TindahanPH'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuToggle((value) => !value)}
            aria-label="Toggle user menu"
            className={`z-99999 flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800 ${
              menuToggle ? 'bg-gray-100 dark:bg-gray-800' : ''
            }`}
          >
            <IconMenuDots className="fill-current" />
          </button>

          <div className="hidden lg:block">
            <form onSubmit={handleGlobalSearch}>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <IconSearch className="fill-gray-500 dark:fill-gray-400" />
                </span>
                <input
                  ref={searchRef}
                  type="text"
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder={user?.role === 'cashier' ? 'Search receipt or customer... (Ctrl+K)' : 'Search product name, SKU, or barcode... (Ctrl+K)'}
                  id="search-input"
                  className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent py-2.5 pl-12 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden xl:w-[400px] dark:border-gray-800 dark:bg-gray-900 dark:bg-white/[0.03] dark:text-white/90 dark:placeholder:text-white/30"
                />
              </div>
            </form>
          </div>
        </div>

        <div
          className={`shadow-theme-md w-full items-center justify-between gap-3 px-5 py-4 lg:flex lg:justify-end lg:px-0 lg:shadow-none ${
            menuToggle ? 'flex' : 'hidden'
          }`}
        >
          <div className="flex items-center gap-2 2xsm:gap-3">
            {canUsePos && (
              <Link
                href="/pos"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-3.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600"
              >
                <IconPos className="h-4 w-4" />
                <span>Open POS</span>
              </Link>
            )}

            <button
              type="button"
              onClick={toggle}
              aria-label="Toggle dark mode"
              className="hover:text-dark-900 relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <IconSun className={`hidden fill-current ${isDark ? 'block' : ''}`} />
              <IconMoon className={`fill-current ${isDark ? 'hidden' : ''}`} />
            </button>
          </div>

          {/* User Area */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((value) => !value)}
              className="flex items-center text-gray-700 dark:text-gray-300"
            >
              {user?.profile_picture ? (
                <span className="mr-3 h-10 w-10 overflow-hidden rounded-full border border-gray-200 dark:border-gray-700">
                  <img src={`/storage/${user.profile_picture}`} alt={user.name} className="h-full w-full object-cover" />
                </span>
              ) : (
                <span className="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                  {(user?.name || 'U').charAt(0).toUpperCase()}
                </span>
              )}

              <div className="mr-2 hidden text-left sm:block">
                <span className="text-theme-sm block font-medium leading-tight text-gray-800 dark:text-white/90">
                  {user?.name ?? 'User'}
                </span>
                <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${roleBadgeClass(user?.role)}`}>
                  {user?.role_label ?? user?.role}
                </span>
              </div>

              <IconChevronDown
                className={`stroke-gray-500 transition-transform dark:stroke-gray-400 ${dropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {dropdownOpen && (
              <div className="shadow-theme-lg dark:bg-gray-dark absolute right-0 mt-[14px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800">
                <div className="px-2 pb-1">
                  <span className="text-theme-sm block font-semibold text-gray-800 dark:text-white/90">
                    {user?.name}
                  </span>
                  <span className="text-theme-xs mt-0.5 block text-gray-500 dark:text-gray-400">
                    @{user?.username} · {user?.email}
                  </span>
                  {user?.stores?.length > 0 && (
                    <span className="mt-1.5 block text-[11px] text-gray-500 dark:text-gray-400">
                      Stores: {user.stores.map((s) => s.code).join(', ')}
                    </span>
                  )}
                </div>

                <ul className="flex flex-col gap-1 border-b border-gray-200 pb-3 pt-3 dark:border-gray-800">
                  <li>
                    <Link
                      href="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="group text-theme-sm flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white"
                    >
                      <IconUsers className="h-5 w-5 text-gray-500 group-hover:text-gray-700 dark:text-gray-400" />
                      My Profile
                    </Link>
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={logout}
                  className="group text-theme-sm mt-2 flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
                >
                  <IconLogout className="h-5 w-5" />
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
