import { adminGet, adminPost, adminPatch } from "../api";

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  active?: boolean;
  status: "ACTIVE" | "MAINTENANCE" | "INACTIVE";
  branchToken?: string;
  lastHeartbeat?: string;
  createdAt: string;
}

export interface CreateBranchRequest {
  id: string;
  name: string;
  address: string;
  phone: string;
  openingTime?: string;
}

export interface UpdateBranchRequest {
  name?: string;
  address?: string;
  phone?: string;
  openingTime?: string;
  active?: boolean;
  status?: Branch["status"];
}

export interface RefreshTokenResponse {
  branchId?: string;
  token?: string;
  branchToken?: string;
  message?: string;
}

export function fetchBranches(): Promise<Branch[]> {
  return adminGet<Branch[]>("branches");
}

export function createBranch(body: CreateBranchRequest): Promise<Branch> {
  return adminPost<Branch>("branches", body);
}

export function updateBranch(id: string, body: UpdateBranchRequest): Promise<Branch> {
  return adminPatch<Branch>(`branches/${id}`, body);
}

export function refreshBranchToken(id: string): Promise<RefreshTokenResponse> {
  return adminPost<RefreshTokenResponse>(`branches/${id}/refresh-token`, {});
}
