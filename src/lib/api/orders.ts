import { adminGet, adminPost, adminPatch, unwrapPage, type PageResponse } from "../api";

export interface Slip {
  id: string;
  orderId?: string;
  customerName?: string;
  amount?: number;
  filePath?: string;
  slipUrl?: string;
  order?: {
    id: string;
    total?: number;
    customerName?: string;
  };
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productTitle: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  status: string;
  type: "HOME_DELIVERY" | "STORE_PICKUP";
  items: OrderItem[];
  total: number;
  branchId?: string;
  branchName?: string;
  courierName?: string;
  trackingNumber?: string;
  createdAt: string;
}

export interface RejectSlipRequest {
  reason: string;
}

export interface DispatchOrderRequest {
  courierName: string;
  trackingNumber: string;
}

export interface UpdateDeliveryStatusRequest {
  status: string;
}

export async function fetchPendingSlips(): Promise<Slip[]> {
  const res = await adminGet<PageResponse<Slip> | Slip[]>("slips/pending");
  return unwrapPage(res);
}

export function approveSlip(id: string): Promise<void> {
  return adminPost<void>(`slips/${id}/approve`, {});
}

export function rejectSlip(id: string, body: RejectSlipRequest): Promise<void> {
  return adminPost<void>(`slips/${id}/reject`, body);
}

export async function fetchOrders(params?: {
  status?: string;
  type?: string;
}): Promise<Order[]> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("orderStatus", params.status);
  if (params?.type) qs.set("fulfillmentType", params.type);
  const query = qs.toString();
  const res = await adminGet<PageResponse<Order & { orderStatus?: string; fulfillmentType?: "HOME_DELIVERY" | "STORE_PICKUP"; totalAmount?: number }> | (Order & { orderStatus?: string; fulfillmentType?: "HOME_DELIVERY" | "STORE_PICKUP"; totalAmount?: number })[]>(`orders${query ? `?${query}` : ""}`);
  return unwrapPage(res).map((o) => ({
    ...o,
    status: o.status ?? o.orderStatus ?? "",
    type: o.type ?? o.fulfillmentType ?? "HOME_DELIVERY",
    total: o.total ?? o.totalAmount ?? 0,
  }));
}

export function fetchOrder(id: string): Promise<Order> {
  return adminGet<Order>(`orders/${id}`);
}

export function dispatchOrder(id: string, body: DispatchOrderRequest): Promise<void> {
  return adminPost<void>(`orders/${id}/dispatch`, body);
}

export function updateDeliveryStatus(
  id: string,
  body: UpdateDeliveryStatusRequest,
): Promise<void> {
  return adminPatch<void>(`orders/${id}/delivery-status`, body);
}

export function cancelOrder(id: string): Promise<void> {
  return adminPost<void>(`orders/${id}/cancel`, {});
}
