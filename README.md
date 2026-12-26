# CyberWrath POS — Multi-Store Inventory & POS System (cyberwrath.tech Demo)

A modern, responsive Multi-Store Inventory and Point of Sale (POS) demo system built by **[cyberwrath.tech](https://cyberwrath.tech)** on the `baseplate-react` starter template (**Laravel 13 + Inertia.js + React 19 + Tailwind CSS v4 + MySQL**), localized for small businesses in the Philippines (`PHP / ₱`, `Asia/Manila`, `YYYY-MM-DD`, configurable 12% VAT, Cash/GCash/Maya/Card/Bank Transfer).

## Features

- **Dashboard**: Total sales, today's sales, total products, low-stock alerts, active stores, 7-day sales chart, branch breakdown, and recent transactions.
- **Store Management**: Multi-branch CRUD, employee-to-store assignment, per-store inventory view, and per-store sales history.
- **Product Catalog**: Products with SKU, barcode support, categories, brands, purchase/selling prices, low-stock thresholds, product images, and branch stock visibility.
- **Inventory Management**: Per-store stock tracking, stock adjustments (with negative-stock protection unless explicitly enabled), atomic store-to-store stock transfers, low-stock alerts, and full movement history with responsible user tracking.
- **Point of Sale (POS)**: Fast checkout with barcode scanner support, product search & category filtering, cart quantity controls, fixed/% discounts, configurable VAT (inclusive/exclusive), multi/split payment methods (Cash, GCash, Maya, Card, Bank Transfer, and custom methods), automatic stock deduction, printable thermal/A4 receipts, and authorized void/refund workflows.
- **Suppliers & Purchases**: Supplier directory, purchase order creation, partial/full stock receiving into store inventory, purchase cost tracking, and PO history.
- **Role-Based Access Control (RBAC)**:
  - **Admin**: Full system access across all stores and settings.
  - **Manager**: Manage assigned stores, employees, inventory, POS, void/refunds, purchases, and reports.
  - **Cashier**: Process POS sales and view transactions for assigned stores.
  - **Inventory Staff**: Manage products, stock adjustments, transfers, suppliers, and purchases for assigned stores.
- **Reports & Exports**: Daily/weekly/monthly sales, sales per store, best-selling products, inventory valuation, low-stock reports, and profit/margin reports — exportable to **CSV** and **Excel (`.xls`)**.
- **Philippine Localization & Settings**: Business details & TIN, currency (`PHP / ₱`), timezone (`Asia/Manila`), configurable VAT, negative-stock toggle, receipt header/footer, and configurable payment methods.

## Setup

### Requirements
- PHP 8.3+ with `pdo_mysql`, `zip`
- Composer 2+
- Node.js 20+ & npm
- MySQL (database: `inventory`)

### Installation

```bash
composer install
cp .env.example .env
# Ensure .env points to MySQL:
# DB_CONNECTION=mysql
# DB_DATABASE=inventory
# DB_USERNAME=root
# DB_PASSWORD=

php artisan key:generate
php artisan storage:link
php artisan migrate --seed
npm install
npm run build
```

Run in development:

```bash
composer dev
```

Or run servers separately:

```bash
php artisan serve
npm run dev
```

## Seeded Demo Accounts

| Role | Username | Email | Password |
| --- | --- | --- | --- |
| Admin | `admin` | `admin@cyberwrath.tech` | `admin123` |
| Manager | `manager` | `manager@cyberwrath.tech` | `manager123` |
| Cashier | `cashier` | `cashier@cyberwrath.tech` | `cashier123` |
| Inventory Staff | `inventory` | `inventory@cyberwrath.tech` | `inventory123` |

## Testing

```bash
php artisan test
```

## Mobile & Desktop Companion App (`mobile-app/`)

The `mobile-app/` directory contains a cross-platform **Next.js 16 + Electron + Capacitor** POS & Inventory client connected to the Laravel REST API (`/api/v1/*` with SHA-256 Bearer token authentication and CORS enabled).

```bash
# Terminal 1: Laravel Web & API server (http://127.0.0.1:8000)
php artisan serve

# Terminal 2: Mobile/Desktop companion app
cd mobile-app
npm install
npm run dev            # Web preview (http://localhost:3000)
npm run electron:dev   # Electron desktop shell
npm run mobile:sync    # Export static bundle (out/) to Capacitor Android/iOS
```
