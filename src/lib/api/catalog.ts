import { adminGet, adminPost, adminPut, adminPatch, adminDelete, unwrapPage, type PageResponse } from "../api";

export interface Category {
  id: string;
  name: string;
  description?: string;
  version?: number;
  productCount?: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  imageUrl?: string;
  categoryId: string;
  categoryName?: string;
  price: number;
  costPrice?: number;
  taxRate?: number;
  uom?: string;
  isScaleItem?: boolean;
  specs?: string;
  warranty?: string;
  version?: number;
  active: boolean;
  trackSerial?: boolean;
  barcodes?: string[];
  assignedBranchIds?: string[];
}

export interface CreateProductRequest {
  categoryId?: string;
  name: string;
  description?: string;
  price: number;
  sku: string;
  imageUrl?: string;
  specs?: string;
  warranty?: string;
  barcodes?: string[];
  branchIds?: string[];
  trackSerial?: boolean;
}

export interface UpdateProductRequest {
  name: string;
  price: number;
  categoryId: string;
  description?: string;
  imageUrl?: string;
  specs?: string;
  warranty?: string;
  active: boolean;
  branchIds?: string[];
  trackSerial?: boolean;
}

export interface CreateCategoryRequest {
  name: string;
  description?: string;
}

export interface UpdateCategoryRequest {
  name: string;
  description?: string;
}

export interface FetchProductsParams {
  page?: number;
  size?: number;
  search?: string;
  categoryId?: string;
  activeOnly?: boolean;
}

export async function fetchProductsPage(
  params: FetchProductsParams = {},
): Promise<PageResponse<Product>> {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set("page", String(params.page));
  if (params.size !== undefined) qs.set("size", String(params.size));
  if (params.search) qs.set("search", params.search);
  if (params.categoryId) qs.set("categoryId", params.categoryId);
  if (params.activeOnly !== undefined) qs.set("activeOnly", String(params.activeOnly));
  const query = qs.toString();
  return adminGet<PageResponse<Product>>(query ? `products?${query}` : "products");
}

export async function fetchProducts(): Promise<Product[]> {
  const res = await adminGet<PageResponse<Product> | Product[]>("products");
  return unwrapPage(res);
}

export function createProduct(body: CreateProductRequest): Promise<Product> {
  return adminPost<Product>("products", body);
}

export function updateProduct(id: string, body: UpdateProductRequest): Promise<Product> {
  return adminPut<Product>(`products/${id}`, body);
}

export function setProductStatus(id: string, active: boolean): Promise<Product> {
  return adminPatch<Product>(`products/${id}/status`, { active });
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await adminGet<PageResponse<Category> | Category[]>("categories");
  return unwrapPage(res);
}

export function createCategory(body: CreateCategoryRequest): Promise<Category> {
  return adminPost<Category>("categories", body);
}

export function updateCategory(id: string, body: UpdateCategoryRequest): Promise<Category> {
  return adminPut<Category>(`categories/${id}`, body);
}

export function deleteCategory(id: string): Promise<void> {
  return adminDelete<void>(`categories/${id}`);
}

export function addBarcode(productId: string, code: string): Promise<void> {
  return adminPost<void>(`products/${productId}/barcodes`, { barcode: code });
}

export function deleteBarcode(productId: string, barcode: string): Promise<void> {
  return adminDelete<void>(`products/${productId}/barcodes/${encodeURIComponent(barcode)}`);
}

/**
 * Resolve a product imageUrl for display in Web Admin.
 * Relative paths like `/uploads/products/...` are resolved against VITE_API_BASE_URL
 * (or left relative so Vite's `/uploads` proxy handles them in dev).
 */
export function resolveAdminImageUrl(imageUrl?: string | null): string {
  if (!imageUrl) return "";
  if (imageUrl.startsWith("/")) {
    const apiBase = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
    return apiBase ? `${apiBase}${imageUrl}` : imageUrl;
  }
  return imageUrl;
}

/**
 * Upload or replace a product photo via Channel 3 (Admin).
 * Sends multipart/form-data to POST /api/v1/admin/products/{productId}/image.
 * Returns the updated Product with the new imageUrl.
 */
export async function uploadProductImage(productId: string, file: File): Promise<Product> {
  const { getAuth, clearAuth } = await import("../auth");
  const auth = getAuth();
  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

  const formData = new FormData();
  formData.append("file", file);

  const headers: Record<string, string> = {};
  if (auth) headers["Authorization"] = `Bearer ${auth.token}`;

  const res = await fetch(`${API_BASE_URL}/api/v1/admin/products/${productId}/image`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (res.status === 401) {
    clearAuth();
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string; error?: string };
      message = body.message ?? body.error ?? message;
    } catch { /* ignore */ }
    throw new Error(message);
  }

  return res.json() as Promise<Product>;
}
