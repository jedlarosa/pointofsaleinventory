import { getPlatform } from "./platform";
import type {
  ApiUser,
  AppSettings,
  DashboardResponse,
  HealthResponse,
  InventoryRow,
  Paginated,
  PaymentMethod,
  PosBootstrapResponse,
  ProductCatalogItem,
  ReportResponse,
  Sale,
  StockMovement,
  StockTransfer,
  StoreSummary,
} from "./types";

const TOKEN_STORAGE_KEY = "cyberwrath_pos_api_token";
const URL_STORAGE_KEY = "cyberwrath_pos_api_base_url";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function getDefaultApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && getPlatform() === "android") {
    return "http://10.0.2.2:8000";
  }

  return "http://127.0.0.1:8000";
}

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return getDefaultApiBaseUrl();
  }

  const saved = window.localStorage.getItem(URL_STORAGE_KEY)?.trim();
  return (saved || getDefaultApiBaseUrl()).replace(/\/+$/, "");
}

export function setApiBaseUrl(url: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const normalized = url.trim().replace(/\/+$/, "");
  if (normalized) {
    window.localStorage.setItem(URL_STORAGE_KEY, normalized);
  } else {
    window.localStorage.removeItem(URL_STORAGE_KEY);
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { baseUrlOverride?: string } = {}
): Promise<T> {
  const { baseUrlOverride, headers: customHeaders, ...rest } = options;
  const baseUrl = (baseUrlOverride ?? getApiBaseUrl()).replace(/\/+$/, "");
  const token = getStoredToken();

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");
  if (rest.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...rest,
      headers,
    });
  } catch {
    throw new ApiError(
      `Unable to reach Laravel API at ${baseUrl}. Make sure "php artisan serve" is running.`,
      0
    );
  }

  const text = await response.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = { message: text };
    }
  }

  if (!response.ok) {
    const fieldErrors = json.errors as Record<string, string[]> | undefined;
    const firstFieldError = fieldErrors
      ? Object.values(fieldErrors).flat()[0]
      : undefined;
    const message =
      firstFieldError ||
      (typeof json.message === "string" && json.message) ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status, fieldErrors);
  }

  return json as T;
}

export const api = {
  health(baseUrlOverride?: string): Promise<HealthResponse> {
    return apiFetch<HealthResponse>("/api/v1/health", { baseUrlOverride });
  },

  async login(payload: {
    username: string;
    password: string;
    device_name?: string;
  }): Promise<{ token: string; user: ApiUser; settings: AppSettings }> {
    const result = await apiFetch<{
      token: string;
      user: ApiUser;
      settings: AppSettings;
    }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredToken(result.token);
    return result;
  },

  me(): Promise<{ user: ApiUser; settings: AppSettings }> {
    return apiFetch<{ user: ApiUser; settings: AppSettings }>("/api/v1/auth/me");
  },

  async logout(): Promise<void> {
    try {
      await apiFetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      setStoredToken(null);
    }
  },

  dashboard(storeId?: number | string): Promise<DashboardResponse> {
    const query = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<DashboardResponse>(`/api/v1/dashboard${query}`);
  },

  posBootstrap(storeId?: number | string): Promise<PosBootstrapResponse> {
    const query = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<PosBootstrapResponse>(`/api/v1/pos/bootstrap${query}`);
  },

  posCheckout(payload: {
    store_id: number;
    customer_name?: string | null;
    discount_type: "fixed" | "percent";
    discount_value: number;
    notes?: string | null;
    items: Array<{ product_id: number; quantity: number; discount_amount?: number }>;
    payments: Array<{
      payment_method_id: number;
      amount: number;
      reference_number?: string | null;
    }>;
  }): Promise<{ message: string; sale: Sale; settings: AppSettings }> {
    return apiFetch("/api/v1/pos/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  sales(params?: {
    store_id?: string;
    search?: string;
    status?: string;
  }): Promise<Paginated<Sale>> {
    const sp = new URLSearchParams();
    if (params?.store_id) sp.set("store_id", params.store_id);
    if (params?.search) sp.set("search", params.search);
    if (params?.status) sp.set("status", params.status);
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    return apiFetch<Paginated<Sale>>(`/api/v1/sales${qs}`);
  },

  voidSale(saleId: number, reason: string): Promise<{ message: string; sale: Sale }> {
    return apiFetch(`/api/v1/sales/${saleId}/void`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },

  refundSale(saleId: number, reason: string): Promise<{ message: string; sale: Sale }> {
    return apiFetch(`/api/v1/sales/${saleId}/refund`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },

  inventory(params?: {
    store_id?: string;
    search?: string;
    low_stock?: boolean;
  }): Promise<Paginated<InventoryRow>> {
    const sp = new URLSearchParams();
    if (params?.store_id) sp.set("store_id", params.store_id);
    if (params?.search) sp.set("search", params.search);
    if (params?.low_stock) sp.set("low_stock", "1");
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    return apiFetch<Paginated<InventoryRow>>(`/api/v1/inventory${qs}`);
  },

  adjustInventory(payload: {
    store_id: number;
    product_id: number;
    direction: "in" | "out";
    quantity: number;
    notes: string;
  }): Promise<{ message: string; movement: StockMovement }> {
    return apiFetch("/api/v1/inventory/adjust", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  transfers(): Promise<Paginated<StockTransfer>> {
    return apiFetch<Paginated<StockTransfer>>("/api/v1/inventory/transfers");
  },

  createTransfer(payload: {
    from_store_id: number;
    to_store_id: number;
    notes?: string;
    items: Array<{ product_id: number; quantity: number }>;
  }): Promise<{ message: string; transfer: StockTransfer }> {
    return apiFetch("/api/v1/inventory/transfers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  movements(storeId?: string): Promise<Paginated<StockMovement>> {
    const qs = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<Paginated<StockMovement>>(`/api/v1/inventory/movements${qs}`);
  },

  products(search?: string): Promise<Paginated<ProductCatalogItem>> {
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    return apiFetch<Paginated<ProductCatalogItem>>(`/api/v1/products${qs}`);
  },

  stores(): Promise<{ stores: StoreSummary[] }> {
    return apiFetch<{ stores: StoreSummary[] }>("/api/v1/stores");
  },

  reports(params?: { store_id?: string; date_from?: string; date_to?: string }): Promise<ReportResponse> {
    const sp = new URLSearchParams();
    if (params?.store_id) sp.set("store_id", params.store_id);
    if (params?.date_from) sp.set("date_from", params.date_from);
    if (params?.date_to) sp.set("date_to", params.date_to);
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    return apiFetch<ReportResponse>(`/api/v1/reports${qs}`);
  },

  settings(): Promise<{ settings: AppSettings; payment_methods: PaymentMethod[] }> {
    return apiFetch("/api/v1/settings");
  },

  updateSettings(payload: Partial<AppSettings>): Promise<{ message: string; settings: AppSettings }> {
    return apiFetch("/api/v1/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};
