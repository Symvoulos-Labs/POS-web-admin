import { adminGet, adminPost, adminPut, adminDelete, unwrapPage, type PageResponse } from "../api";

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
  barcodes?: string[];
}

export interface CreateProductRequest {
  sku: string;
  name: string;
  description?: string;
  imageUrl?: string;
  categoryId: string;
  price: number;
  costPrice?: number;
  taxRate?: number;
  uom?: string;
  isScaleItem?: boolean;
  specs?: string;
  warranty?: string;
  active?: boolean;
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
}

export interface CreateCategoryRequest {
  name: string;
  description?: string;
}

export interface UpdateCategoryRequest {
  name: string;
  description?: string;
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

export function deleteProduct(id: string): Promise<void> {
  return adminDelete<void>(`products/${id}`);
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
