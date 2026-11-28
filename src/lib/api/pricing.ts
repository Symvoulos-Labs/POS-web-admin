import { adminPatch } from "../api";
import { fetchProducts } from "./catalog";

export interface BranchProductPricing {
  productId: string;
  productTitle: string;
  sku: string;
  basePrice: number;
  overridePrice: number | null;
  active: boolean;
}

export interface UpdatePricingRequest {
  overridePrice?: number | null;
  active?: boolean;
}

export async function fetchBranchPricing(_branchId: string): Promise<BranchProductPricing[]> {
  const products = await fetchProducts();
  return products.map((p) => ({
    productId: p.id,
    productTitle: p.name,
    sku: p.sku,
    basePrice: p.price,
    overridePrice: null,
    active: p.active,
  }));
}

export function updateBranchProductPricing(
  branchId: string,
  productId: string,
  body: UpdatePricingRequest,
): Promise<BranchProductPricing> {
  return adminPatch<BranchProductPricing>(
    `branches/${branchId}/products/${productId}/pricing`,
    body,
  );
}
