import { Link, usePage } from '@inertiajs/react';
import {
  IconBox,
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
    title: 'OPERATIONS',
    items: [
      { key: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: IconGrid, roles: ['admin', 'manager', 'cashier', 'inventory_staff'] },
      { key: 'pos', label: 'Point of Sale', href: '/pos', icon: IconPos, roles: ['admin', 'manager', 'cashier'] },
      { key: 'sales', label: 'Sales History', href: '/sales', icon: IconReceipt, roles: ['admin', 'manager', 'cashier'] },
    ],
  },
  {
    title: 'CATALOG & STOCK',
    items: [
      { key: 'products', label: 'Products', href: '/products', icon: IconBox, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'taxonomy', label: 'Categories & Brands', href: '/catalog/taxonomy', icon: IconTag, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'inventory', label: 'Inventory', href: '/inventory', exact: true, icon: IconLayers, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'transfers', label: 'Stock Transfers', href: '/inventory/transfers', icon: IconTransfer, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'movements', label: 'Stock History', href: '/inventory/movements', icon: IconHistory, roles: ['admin', 'manager', 'inventory_staff'] },
    ],
  },
  {
    title: 'PURCHASING',
    items: [
      { key: 'suppliers', label: 'Suppliers', href: '/suppliers', icon: IconBuilding, roles: ['admin', 'manager', 'inventory_staff'] },
      { key: 'purchases', label: 'Purchases', href: '/purchases', icon: IconTruck, roles: ['admin', 'manager', 'inventory_staff'] },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { key: 'stores', label: 'Stores', href: '/stores', icon: IconStore, roles: ['admin', 'manager'] },
      { key: 'users', label: 'Users & Roles', href: '/users', icon: IconUsers, roles: ['admin', 'manager'] },
      { key: 'reports', label: 'Reports', href: '/reports', icon: IconChart, roles: ['admin', 'manager'] },
      { key: 'settings', label: 'Settings', href: '/settings', icon: IconSettings, roles: ['admin'] },
    ],
  },
];

export default function Sidebar({ sidebarToggle }) {
  const { url, props } = usePage();
  const role = props.auth?.user?.role ?? '';
  const businessName = props.settings?.business_name || 'TindahanPH';
  const currentPath = url.split('?')[0];

  const isActive = (item) => {
    if (item.exact) {
      return currentPath === item.href;
    }

    return currentPath === item.href || currentPath.startsWith(`${item.href}/`);
  };

  return (
    <aside
      className={`sidebar fixed left-0 top-0 z-9999 flex h-screen w-[280px] flex-col overflow-y-hidden border-r border-gray-200 bg-white px-5 dark:border-gray-800 dark:bg-black lg:static lg:translate-x-0 ${
        sidebarToggle ? 'translate-x-0 lg:w-[90px]' : '-translate-x-full'
      }`}
    >
      {/* SIDEBAR HEADER */}
      <div
        className={`sidebar-header flex items-center gap-3 pb-6 pt-7 ${
          sidebarToggle ? 'justify-center' : 'justify-between'
        }`}
      >
        <Link href="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <img
            className="h-9 w-9 shrink-0 rounded-lg"
            src="/images/logo/logo-icon.svg"
            alt="POS Logo"
          />
          <div className={`min-w-0 ${sidebarToggle ? 'lg:hidden' : ''}`}>
            <p className="truncate text-base font-bold text-gray-900 dark:text-white">
              {businessName}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Multi-Store POS</p>
          </div>
        </Link>
      </div>
      {/* SIDEBAR HEADER */}

      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto pb-8 duration-300 ease-linear">
        <nav className="space-y-5">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.roles.includes(role));
            if (visibleItems.length === 0) {
              return null;
            }

            return (
              <div key={group.title}>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider leading-[20px] text-gray-400">
                  <span className={`menu-group-title ${sidebarToggle ? 'lg:hidden' : ''}`}>
                    {group.title}
                  </span>

                  <IconMenuDots
                    className={`mx-auto fill-current menu-group-icon ${
                      sidebarToggle ? 'hidden lg:block' : 'hidden'
                    }`}
                  />
                </h3>

                <ul className="flex flex-col gap-1.5">
                  {visibleItems.map((item) => {
                    const active = isActive(item);
                    const Icon = item.icon;

                    return (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          title={item.label}
                          className={`menu-item group ${active ? 'menu-item-active' : 'menu-item-inactive'}`}
                        >
                          <Icon className={`shrink-0 ${active ? 'menu-item-icon-active' : 'menu-item-icon-inactive'}`} />

                          <span className={`menu-item-text truncate ${sidebarToggle ? 'lg:hidden' : ''}`}>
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
    </aside>
  );
}
