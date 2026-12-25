export type UserRole = "admin" | "manager" | "cashier" | "inventory_staff";

export interface StoreSummary {
  id: number;
  name: string;
  code: string;
  address?: string;
  phone?: string | null;
  is_active?: boolean;
  users_count?: number;
  inventories_count?: number;
  total_sales_amount?: number | string | null;
  total_stock_units?: number | string | null;
}

export interface ApiUser {
  id: number;
  name: string;
  username: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  role_label: string;
  is_admin: boolean;
  can_void_sales: boolean;
  can_manage_settings: boolean;
  stores: StoreSummary[];
}

export interface AppSettings {
  business_name: string;
  business_address: string;
  business_phone: string;
  business_tin: string;
  currency_code: string;
  currency_symbol: string;
  timezone: string;
  date_format: string;
  vat_enabled: boolean;
  vat_rate: number;
  vat_inclusive: boolean;
  allow_negative_stock: boolean;
  receipt_header: string;
  receipt_footer: string;
}

export interface HealthResponse {
  status: string;
  app: string;
  currency_code: string;
  currency_symbol: string;
  timezone: string;
  server_time: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  code: string;
  requires_reference: boolean;
  is_active?: boolean;
}

export interface PosProduct {
  id: number;
  name: string;
  sku: string;
  barcode?: string | null;
  category_id?: number | null;
  category_name: string;
  brand_name: string;
  selling_price: number;
  purchase_price: number;
  unit: string;
  image?: string | null;
  stock: number;
  low_stock_threshold: number;
}

export interface Category {
  id: number;
  name: string;
  products_count?: number;
}

export interface PosBootstrapResponse {
  stores: StoreSummary[];
  selected_store_id: number | null;
  products: PosProduct[];
  categories: Category[];
  payment_methods: PaymentMethod[];
  settings: AppSettings;
}

export interface SaleItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number | string;
  cost_price: number | string;
  discount_amount: number | string;
  line_total: number | string;
}

export interface SalePayment {
  id: number;
  payment_method_id: number;
  amount: number | string;
  reference_number?: string | null;
  payment_method?: {
    id: number;
    name: string;
    code: string;
  };
}

export interface Sale {
  id: number;
  transaction_number: string;
  store_id: number;
  user_id: number;
  customer_name?: string | null;
  subtotal: number | string;
  discount_type: string;
  discount_value: number | string;
  discount_amount: number | string;
  tax_rate: number | string;
  tax_inclusive: boolean;
  tax_amount: number | string;
  total_amount: number | string;
  paid_amount: number | string;
  change_amount: number | string;
  status: "completed" | "voided" | "refunded";
  void_reason?: string | null;
  voided_at?: string | null;
  sold_at: string;
  items_count?: number;
  store?: StoreSummary;
  user?: { id: number; name: string; username?: string };
  voided_by_user?: { id: number; name: string } | null;
  items?: SaleItem[];
  payments?: SalePayment[];
}

export interface InventoryRow {
  id: number;
  store_id: number;
  product_id: number;
  quantity: number;
  reorder_level?: number | null;
  store?: StoreSummary;
  product?: {
    id: number;
    name: string;
    sku: string;
    barcode?: string | null;
    unit: string;
    selling_price: number | string;
    purchase_price: number | string;
    low_stock_threshold: number;
    category?: { id: number; name: string } | null;
  };
}

export interface StockTransfer {
  id: number;
  transfer_number: string;
  from_store?: StoreSummary;
  to_store?: StoreSummary;
  user?: { id: number; name: string };
  notes?: string | null;
  transferred_at: string;
  items?: Array<{
    id: number;
    quantity: number;
    product?: { id: number; name: string; sku: string };
  }>;
}

export interface StockMovement {
  id: number;
  type: string;
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  notes?: string | null;
  created_at: string;
  store?: StoreSummary;
  product?: { id: number; name: string; sku: string };
  user?: { id: number; name: string };
}

export interface ProductCatalogItem {
  id: number;
  name: string;
  sku: string;
  barcode?: string | null;
  purchase_price: number | string;
  selling_price: number | string;
  low_stock_threshold: number;
  unit: string;
  is_active: boolean;
  total_stock?: number;
  category?: { id: number; name: string } | null;
  brand?: { id: number; name: string } | null;
  inventories?: Array<{
    id: number;
    quantity: number;
    reorder_level?: number | null;
    store?: StoreSummary;
  }>;
}

export interface DashboardResponse {
  stores: StoreSummary[];
  selected_store_id: number | null;
  metrics: {
    total_sales: number;
    today_sales: number;
    today_transactions: number;
    total_products: number;
    low_stock_count: number;
    total_stores: number;
  };
  sales_trend: Array<{ date: string; label: string; total: number }>;
  sales_by_store: Array<{
    id: number;
    name: string;
    code: string;
    total_sales: number;
    today_sales: number;
  }>;
  low_stock_items: InventoryRow[];
  recent_transactions: Sale[];
}

export interface ReportResponse {
  date_from: string;
  date_to: string;
  summary: {
    transactions: number;
    total_revenue: number;
    total_cogs: number;
    gross_profit: number;
    margin_percent: number;
    total_tax: number;
    total_discount: number;
  };
  sales_by_store: Array<{
    store_id: number;
    store_code: string;
    store_name: string;
    transactions: number;
    total_sales: number;
  }>;
  best_sellers: Array<{
    product_id: number;
    sku: string;
    product_name: string;
    units_sold: number | string;
    revenue: number | string;
  }>;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}
