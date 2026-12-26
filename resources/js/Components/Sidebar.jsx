import { Link, usePage } from '@inertiajs/react';
import {
  IconBox,
  IconBrandMark,
  IconBuilding,
  IconChart,
  IconGrid,
  IconHistory,
  IconLayers,
  IconMenuDots,
  IconPos,
  IconReceipt,
  IconSettings,
  IconStore,
  IconTag,
  IconTransfer,
  IconTruck,
  IconUsers,
} from './Icons';

const navGroups = [
  {
    title: 'Operations',
    items: [
      { key: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: IconGrid, roles: ['admin', 'manager', 'cashier', 'inventory_staff'] },
      { key: 'pos', label: 'Point of Sale', href: '/pos', icon: IconPos, roles: ['admin', 'manager', 'cashier'] },
      { key: 'sales', label: 'Sales History', href: '/sales', icon: IconReceipt, roles: ['admin', 'manager', 'cashier'] },
    ],
  },
  {
    title: 'Catalog & Stock',
    items: [
      { key: 'products', label: 'Products', href: '/products', icon: IconBox, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'taxonomy', label: 'Categories & Brands', href: '/catalog/taxonomy', icon: IconTag, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'inventory', label: 'Inventory', href: '/inventory', exact: true, icon: IconLayers, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'transfers', label: 'Stock Transfers', href: '/inventory/transfers', icon: IconTransfer, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'movements', label: 'Stock History', href: '/inventory/movements', icon: IconHistory, roles: ['admin', 'manager', 'inventory_staff'] },
    ],
  },
  {
    title: 'Purchasing',
    items: [
      { key: 'suppliers', label: 'Suppliers', href: '/suppliers', icon: IconBuilding, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'purchases', label: 'Purchase Orders', href: '/purchases', icon: IconTruck, roles: ['admin', 'manager', 'inventory_staff'] },
    ],
  },
  {
    title: 'Management',
    items: [
      { key: 'stores', label: 'Store Branches', href: '/stores', icon: IconStore, roles: ['admin', 'manager'] },
      { key: 'users', label: 'Users & Roles', href: '/users', icon: IconUsers, roles: ['admin', 'manager'] },
      { key: 'reports', label: 'Reports & Export', href: '/reports', icon: IconChart, roles: ['admin', 'manager'] },
      { key: 'settings', label: 'Settings', href: '/settings', icon: IconSettings, roles: ['admin'] },
    ],
  },
];

export default function Sidebar({ sidebarToggle }) {
  const { url, props } = usePage();
  const user = props.auth?.user;
  const role = user?.role ?? '';
  const storeCount = user?.stores?.length ?? 0;
  const businessName = props.settings?.business_name || 'CyberWrath Retail POS';
  const currencyCode = props.settings?.currency_code || 'PHP';
  const currentPath = url.split('?')[0];

  const isActive = (item) => {
    if (item.exact) {
      return currentPath === item.href;
    }

    return currentPath === item.href || currentPath.startsWith(`${item.href}/`);
  };

  return (
    <aside
      className={`sidebar fixed left-0 top-0 z-9999 flex h-screen w-[276px] flex-col overflow-y-hidden border-r border-gray-200/90 bg-white px-4 transition-all duration-200 dark:border-gray-800 dark:bg-gray-950 lg:static lg:translate-x-0 ${
        sidebarToggle ? 'translate-x-0 lg:w-[84px]' : '-translate-x-full'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`flex items-center gap-3 border-b border-gray-100 py-5 dark:border-gray-800/80 ${
          sidebarToggle ? 'justify-center' : 'px-1'
        }`}
      >
        <Link href="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <IconBrandMark className="h-9 w-9 shrink-0 shadow-theme-xs" />
          <div className={`min-w-0 ${sidebarToggle ? 'lg:hidden' : ''}`}>
            <p className="truncate text-[15px] font-bold tracking-tight text-gray-900 dark:text-white">
              {businessName}
            </p>
            <p className="font-mono text-[10px] font-semibold text-brand-600 dark:text-brand-400">
              cyberwrath.tech · DEMO
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto py-5">
        <nav className="space-y-6">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.roles.includes(role));
            if (visibleItems.length === 0) {
              return null;
            }

            return (
              <div key={group.title}>
                <h3 className="mb-2.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  <span className={sidebarToggle ? 'lg:hidden' : ''}>{group.title}</span>
                  <IconMenuDots
                    className={`mx-auto h-4 w-4 fill-current ${
                      sidebarToggle ? 'hidden lg:block' : 'hidden'
                    }`}
                  />
                </h3>

                <ul className="flex flex-col gap-1">
                  {visibleItems.map((item) => {
                    const active = isActive(item);
                    const Icon = item.icon;

                    return (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          title={item.label}
                          className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                            sidebarToggle ? 'lg:justify-center lg:px-0' : ''
                          } ${
                            active
                              ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                              : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-100'
                          }`}
                        >
                          {active && !sidebarToggle && (
                            <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />
                          )}
                          <Icon
                            className={`h-5 w-5 shrink-0 transition ${
                              active
                                ? 'text-brand-600 dark:text-brand-400'
                                : 'text-gray-400 group-hover:text-gray-700 dark:text-gray-500 dark:group-hover:text-gray-200'
                            }`}
                          />
                          <span className={`truncate ${sidebarToggle ? 'lg:hidden' : ''}`}>
                            {item.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Compact Environment Status & cyberwrath.tech Attribution Footer */}
      <div className={`space-y-2 border-t border-gray-100 py-3.5 dark:border-gray-800/80 ${sidebarToggle ? 'lg:hidden' : ''}`}>
        <div className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 dark:bg-gray-900">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success-500" />
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
              {storeCount} {storeCount === 1 ? 'Branch' : 'Branches'}
            </span>
          </div>
          <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-500 shadow-theme-xs dark:bg-gray-800 dark:text-gray-400">
            {currencyCode} · PH
          </span>
        </div>
        <a
          href="https://cyberwrath.tech"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-medium text-gray-400 transition hover:text-brand-600 dark:hover:text-brand-400"
        >
          <span>Demo Project</span>
          <span className="font-mono font-semibold text-gray-600 dark:text-gray-300">cyberwrath.tech ↗</span>
        </a>
      </div>
    </aside>
  );
}
