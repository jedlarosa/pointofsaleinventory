# AGENTS.md

# Project: Multi-Store Inventory & POS System

## 1. Project Goal

Build a simple, modern, and easy-to-use Multi-Store Inventory and Point of Sale (POS) system for a small business in the Philippines.

The system should allow the business owner to manage multiple stores, products, inventory, sales, purchases, employees, and reports from one application.

## 2. Required Template

**Use this template ONLY:**

https://gitlab.com/czar.gaba/baseplate-react

Rules:
- Use the existing template as the foundation.
- Do not replace it with another starter template.
- Reuse its existing components, layouts, styling, and structure.
- Keep the existing design system consistent.
- Do not unnecessarily rewrite working code.
- Inspect the project structure before making changes.

## 3. Git Repository

Remote repository:

https://github.com/jedlarosa/pointofsaleinventory.git

Use this repository as the Git remote (`origin`).

Do not overwrite existing remote history. Check the repository and current Git configuration before pushing changes.

## 4. Database Configuration

Use MySQL.

```env
DB_DATABASE=inventory
DB_USERNAME=root
DB_PASSWORD=
```

Never commit `.env` or database credentials to Git.

## 5. Main Features

### Dashboard
- Total sales
- Today's sales
- Total products
- Low-stock products
- Total stores
- Recent transactions

### Store Management
- Create and manage multiple stores.
- Store name and address.
- Assign employees to stores.
- View inventory per store.
- View sales per store.

### Product Management
- Add, edit, and delete products.
- Product name and SKU.
- Barcode support.
- Categories and brands.
- Purchase price and selling price.
- Product images.
- Stock quantity.

### Inventory Management
- Track stock per store.
- Stock adjustments.
- Stock transfers between stores.
- Low-stock alerts.
- Inventory history.
- Stock movement tracking.

### Point of Sale (POS)
- Simple and fast checkout interface.
- Barcode scanning.
- Search products.
- Shopping cart.
- Quantity adjustment.
- Discounts.
- Multiple payment methods.
- Cash, GCash, Maya, and other configurable payment methods.
- Automatic inventory deduction.
- Printable sales receipts.
- Transaction history.

### Purchases and Suppliers
- Manage suppliers.
- Record product purchases.
- Receive purchased stock.
- Track purchase costs.
- Purchase history.

### User Management
Implement role-based access control:

- Admin – Full system access.
- Manager – Manage assigned stores and employees.
- Cashier – Process sales and view permitted transactions.
- Inventory Staff – Manage stock and inventory.

Users should only access stores and features permitted by their assigned roles.

### Reports
- Daily, weekly, and monthly sales.
- Sales per store.
- Best-selling products.
- Inventory reports.
- Low-stock reports.
- Profit reports.
- Export reports to CSV or Excel.

## 6. Philippine Localization

- Default currency: Philippine Peso (PHP / ₱).
- Default timezone: Asia/Manila.
- Date format: YYYY-MM-DD.
- Support cash and popular local digital payment methods.
- Make VAT and tax settings configurable.
- Support configurable receipt information and business details.

## 7. Development Rules

- Keep the application simple and user-friendly.
- Use clean, maintainable code.
- Follow the existing project architecture.
- Use reusable components.
- Validate all forms.
- Implement proper authentication and authorization.
- Prevent unauthorized access to other stores' data.
- Use database migrations and seeders.
- Add appropriate database indexes.
- Use transactions for sales and stock movements.
- Never allow stock quantities to become negative unless explicitly configured.
- Handle errors properly.
- Avoid unnecessary dependencies and features.

## 8. Important Business Rules

1. Every product's inventory must be tracked separately per store.
2. A sale must automatically deduct stock from the selected store.
3. Stock transfers must deduct from the source store and add to the destination store.
4. Every inventory movement must have a transaction history.
5. Every sale must have a unique transaction number.
6. Only authorized users can void or refund transactions.
7. Cashiers must not access administrative settings.
8. Managers should only manage their assigned stores.
9. All important transactions must record the responsible user.

## 9. Development Workflow

Follow these steps:

1. Inspect the existing baseplate-react template.
2. Understand its architecture and existing dependencies.
3. Set up the project and database connection.
4. Design the database structure.
5. Implement authentication and user roles.
6. Implement store management.
7. Implement product and inventory management.
8. Implement POS and sales transactions.
9. Implement purchasing and suppliers.
10. Implement dashboard and reports.
11. Test all major features.
12. Fix bugs before considering the project complete.

Build incrementally. Do not attempt to implement everything in one step.

## 10. Final Instructions

- Use ONLY the specified baseplate-react template as the starting template.
- Do not introduce unrelated features.
- Prioritize functionality, simplicity, and reliability.
- Keep the UI responsive for desktop, tablet, and mobile.
- Make sure the application works with the provided MySQL configuration.
- Test important workflows before marking them complete.
- Keep Git commits organized and meaningful.
- Use the specified GitHub repository as the remote destination.

**Main priority: Build a reliable, simple, multi-store inventory and POS system suitable for a small business in the Philippines.**