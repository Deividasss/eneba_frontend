import type { ApiListResponse, HomePage, Order, Product, User } from "./types";

const apiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");

function getApiBase(): string {
  if (!apiBase) {
    throw new Error("VITE_API_BASE_URL is not set. Add it to .env.local and restart the frontend.");
  }
  return apiBase;
}

async function fetchApi(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, credentials: "include" });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Could not reach ${getApiBase()}. Check that the Symfony backend is running and allows this frontend origin in CORS.`);
    }
    throw error;
  }
}

async function responseJson<T>(response: Response): Promise<T> {
  let body: { message?: string } | T | undefined;
  try {
    body = await response.json() as { message?: string } | T;
  } catch {
    body = undefined;
  }

  if (!response.ok) {
    const message = body && typeof body === "object" && "message" in body && typeof body.message === "string"
      ? body.message
      : `Request failed (${response.status})`;
    throw new Error(message);
  }
  if (body === undefined) {
    throw new Error("The backend returned an invalid JSON response.");
  }
  return body as T;
}

async function getCsrfToken(): Promise<string> {
  const response = await fetchApi(`${getApiBase()}/api/v1/auth/csrf`);
  const body = await responseJson<{ csrfToken: string }>(response);
  if (!body.csrfToken) {
    throw new Error("The backend did not provide a CSRF token.");
  }
  return body.csrfToken;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-CSRF-Token", await getCsrfToken());
  }

  const response = await fetchApi(`${getApiBase()}${path}`, { ...init, method, headers });
  return responseJson<T>(response);
}

export async function getHomepage(): Promise<HomePage> {
  return request<HomePage>("/api/v1/homepage");
}

export interface ProductFilters {
  q?: string;
  platform?: string;
  region?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
}

export async function getProducts(filters: ProductFilters = {}): Promise<ApiListResponse<Product>> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  return request<ApiListResponse<Product>>(`/api/v1/products?${params.toString()}`);
}

export async function getProduct(slug: string): Promise<Product> {
  return request<Product>(`/api/v1/products/${encodeURIComponent(slug)}`);
}

export async function signIn(email: string, password: string): Promise<User> {
  return request<User>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export async function signUp(name: string, email: string, password: string): Promise<User> {
  return request<User>("/api/v1/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) });
}

export async function checkout(items: { productId: string; quantity: number }[]): Promise<Order> {
  return request<Order>("/api/v1/orders", {
    method: "POST",
    body: JSON.stringify({ items, paymentMethod: "test" }),
  });
}

export async function getOrders(): Promise<Order[]> {
  return request<Order[]>("/api/v1/orders");
}
