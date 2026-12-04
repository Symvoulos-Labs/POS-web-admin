import { adminGet, adminPost, adminPut, unwrapPage, type PageResponse } from "../api";

export interface StockEntry {
  productId: string;
  productTitle: string;
  sku: string;
  branchId: string;
  quantity: number;
  lowStockThreshold?: number;
}

export interface StockAdjustmentRequest {
  branchId: string;
  productId: string;
  changeQty: number;
  reasonCode: string;
  referenceId: string;
}

export interface StockLog {
  id: string;
  productId: string;
  productTitle: string;
  branchId: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface TransferItem {
  productId: string;
  productTitle: string;
  quantity: number;
}

export interface TransferUnit {
  id: string;
  unitBarcode: string;
  serialNumber?: string | null;
  status: "IN_STOCK" | "IN_TRANSIT" | "SOLD" | "LOST_IN_TRANSIT" | string;
}

export interface Transfer {
  id: string;
  sourceBranchId: string;
  sourceBranchName?: string;
  destinationBranchId: string;
  destinationBranchName?: string;
  productId?: string;
  productName?: string;
  productSku?: string;
  quantity?: number;
  receivedQuantity?: number | null;
  dispatchedBy?: string | null;
  receivedBy?: string | null;
  dispatchedAt?: string | null;
  receivedAt?: string | null;
  discrepancyNotes?: string | null;
  units?: TransferUnit[];
  status: "PENDING" | "IN_TRANSIT" | "RECEIVED" | "PARTIALLY_RECEIVED" | "LOST" | "CANCELLED";
  items?: TransferItem[];
  createdAt: string;
}

export interface CreateTransferRequest {
  sourceBranchId: string;
  destinationBranchId: string;
  productId: string;
  quantity: number;
}

export async function fetchInventory(branchId?: string): Promise<StockEntry[]> {
  const path = branchId ? `inventory?branchId=${branchId}` : "inventory";
  const res = await adminGet<PageResponse<StockEntry> | StockEntry[]>(path);
  return unwrapPage(res);
}

export function adjustStock(body: StockAdjustmentRequest): Promise<void> {
  return adminPost<void>("inventory/adjust", body);
}

export function fetchInventoryLogs(): Promise<StockLog[]> {
  return adminGet<StockLog[]>("inventory/logs");
}

export function fetchTransfers(): Promise<Transfer[]> {
  return adminGet<Transfer[]>("transfers");
}

export function createTransfer(body: CreateTransferRequest): Promise<Transfer> {
  return adminPost<Transfer>("transfers", body);
}

export function markTransferLost(id: string, notes?: string): Promise<Transfer> {
  return adminPut<Transfer>(`transfers/${id}/lost`, notes ? { notes } : {});
}
