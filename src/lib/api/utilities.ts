import { adminDelete, adminGet, adminPatch, type PageResponse } from "../api";

export interface UtilityBillPayment {
  id: string;
  branchId: string;
  branchName: string | null;
  orderId: string;
  orderNumber: string | null;
  utilityType: "WATER" | "ELECTRICITY" | string;
  accountReference: string;
  providerName: string | null;
  amount: number;
  paymentMethod: string;
  customerName: string | null;
  customerPhone: string | null;
  collectedBy: string | null;
  collectedByName: string | null;
  collectedAt: string;
  settlementStatus: "PENDING" | "PAID" | string;
  externalReference: string | null;
  settlementNotes: string | null;
  settledBy: string | null;
  settledByName: string | null;
  settledAt: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  deleteReason: string | null;
  deleted: boolean;
}

export interface UtilityBillBranchBreakdown {
  branchId: string;
  branchName: string;
  pendingCount: number;
  pendingAmount: number;
  paidCount: number;
  paidAmount: number;
  totalAmount: number;
}

export interface UtilityBillSummary {
  totalCount: number;
  totalAmount: number;
  pendingCount: number;
  pendingAmount: number;
  paidCount: number;
  paidAmount: number;
  waterCount: number;
  waterAmount: number;
  electricityCount: number;
  electricityAmount: number;
  branches: UtilityBillBranchBreakdown[];
}

export interface UtilityBillFilters {
  branchId?: string;
  utilityType?: string;
  status?: string;
  q?: string;
  fromInstant?: string;
  toInstant?: string;
  includeDeleted?: boolean;
  page?: number;
  size?: number;
}

function toQueryString(filters: UtilityBillFilters): string {
  const params = new URLSearchParams();
  if (filters.branchId) params.set("branchId", filters.branchId);
  if (filters.utilityType) params.set("utilityType", filters.utilityType);
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  if (filters.fromInstant) params.set("fromInstant", filters.fromInstant);
  if (filters.toInstant) params.set("toInstant", filters.toInstant);
  if (filters.includeDeleted) params.set("includeDeleted", "true");
  if (filters.page !== undefined) params.set("page", String(filters.page));
  if (filters.size !== undefined) params.set("size", String(filters.size));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function fetchUtilityBills(filters: UtilityBillFilters = {}): Promise<PageResponse<UtilityBillPayment>> {
  return adminGet<PageResponse<UtilityBillPayment>>(`utilities${toQueryString(filters)}`);
}

export function fetchUtilityBillSummary(
  filters: Pick<UtilityBillFilters, "branchId" | "fromInstant" | "toInstant"> = {},
): Promise<UtilityBillSummary> {
  return adminGet<UtilityBillSummary>(`utilities/summary${toQueryString(filters)}`);
}

export function settleUtilityBill(
  id: string,
  body: { externalReference?: string; settlementNotes?: string },
): Promise<UtilityBillPayment> {
  return adminPatch<UtilityBillPayment>(`utilities/${encodeURIComponent(id)}/settle`, body);
}

export function revertUtilityBill(id: string, body: { notes?: string } = {}): Promise<UtilityBillPayment> {
  return adminPatch<UtilityBillPayment>(`utilities/${encodeURIComponent(id)}/revert`, body);
}

export function editUtilityBill(
  id: string,
  body: {
    amount?: number;
    accountReference?: string;
    providerName?: string;
    customerName?: string;
    customerPhone?: string;
  },
): Promise<UtilityBillPayment> {
  return adminPatch<UtilityBillPayment>(`utilities/${encodeURIComponent(id)}`, body);
}

export function softDeleteUtilityBill(
  id: string,
  body: { deleteReason?: string } = {},
): Promise<UtilityBillPayment> {
  return adminDelete<UtilityBillPayment>(`utilities/${encodeURIComponent(id)}`, body);
}
