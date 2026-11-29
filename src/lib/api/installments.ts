import { adminDelete, adminGet, adminPost, type PageResponse } from "../api";

export interface InstallmentDue {
  id: string;
  sequence: number;
  dueAt: string;
  amount: number;
  paidAmount: number;
  status: string;
}

export interface InstallmentAccount {
  id: string;
  orderId: string;
  branchId: string;
  branchName: string;
  customerId: string | null;
  customerName: string;
  customerIdNumber: string | null;
  customerPhone: string | null;
  months: number;
  downPayment: number;
  principal: number;
  interestRate: number;
  totalPayable: number;
  balance: number;
  status: string;
  dues: InstallmentDue[];
  createdAt: string;
}

export interface InstallmentStats {
  activeAccountsCount: number;
  totalOutstandingBalance: number;
  overdueAccountsCount: number;
  monthlyExpectedRecovery: number;
}

export interface CreditBlockHistoryEntry {
  id: string;
  customerId: string;
  action: string;
  reason: string | null;
  actorId: string;
  actorRole: string;
  branchId: string | null;
  createdAt: string;
}

export interface InstallmentQueryParams {
  branchId?: string;
  status?: string;
  overdueOnly?: boolean;
  page?: number;
  size?: number;
}

export function fetchInstallments(
  params: InstallmentQueryParams = {},
): Promise<PageResponse<InstallmentAccount>> {
  const sp = new URLSearchParams();
  if (params.branchId) sp.set("branchId", params.branchId);
  if (params.status) sp.set("status", params.status);
  if (params.overdueOnly) sp.set("overdueOnly", "true");
  sp.set("page", String(params.page ?? 0));
  sp.set("size", String(params.size ?? 50));
  const qs = sp.toString();
  return adminGet<PageResponse<InstallmentAccount>>(`installments${qs ? `?${qs}` : ""}`);
}

export function fetchInstallmentStats(branchId?: string): Promise<InstallmentStats> {
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : "";
  return adminGet<InstallmentStats>(`installments/stats${qs}`);
}

export function fetchOverdueInstallments(branchId?: string): Promise<InstallmentAccount[]> {
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : "";
  return adminGet<InstallmentAccount[]>(`installments/overdue${qs}`);
}

export function blockCustomerCredit(
  customerId: string,
  reason: string,
): Promise<{ success: boolean; customerId: string; isCreditBlocked: boolean }> {
  return adminPost(`customers/${encodeURIComponent(customerId)}/credit-block`, { reason });
}

export function unblockCustomerCredit(
  customerId: string,
): Promise<{ success: boolean; customerId: string; isCreditBlocked: boolean }> {
  return adminDelete(`customers/${encodeURIComponent(customerId)}/credit-block`);
}

export function fetchCreditBlockHistory(
  customerId: string,
): Promise<CreditBlockHistoryEntry[]> {
  return adminGet<CreditBlockHistoryEntry[]>(
    `customers/${encodeURIComponent(customerId)}/credit-block-history`,
  );
}
