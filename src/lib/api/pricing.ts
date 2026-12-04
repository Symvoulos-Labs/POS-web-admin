import { adminGet, adminPatch } from "../api";

export interface BranchProductPricing {
  branchId: string;
  productId: string;
  productName: string;
  sku: string;
  basePrice: number;
  priceOverride: number | null;
  effectivePrice: number;
  discountPct: number;
  branchActive: boolean;
  globalActive: boolean;
  effectiveActive: boolean;
  updatedAt?: string;
}

export interface UpdatePricingRequest {
  priceOverride?: number | null;
  discountPct?: number;
  active?: boolean;
}

export async function fetchBranchPricing(branchId: string): Promise<BranchProductPricing[]> {
  return adminGet<BranchProductPricing[]>(`branches/${branchId}/pricing`);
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
