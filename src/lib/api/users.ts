import { adminGet, adminPost, adminPatch, adminDelete, unwrapPage, type PageResponse } from "../api";

export type UserRole =
  | "SUPER_ADMIN"
  | "HQ_ADMIN"
  | "BRANCH_MANAGER"
  | "STORE_KEEPER"
  | "CASHIER";

export interface AdminUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  branchId: string | null;
  branchName?: string | null;
  active: boolean;
  createdAt: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  fullName: string;
  role: UserRole;
  branchId?: string;
  pin?: string;
}

export interface UpdateUserRequest {
  fullName?: string;
  role?: UserRole;
  branchId?: string | null;
  active?: boolean;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

export interface SetPinRequest {
  pin: string;
}

export async function fetchUsers(): Promise<AdminUser[]> {
  const res = await adminGet<PageResponse<AdminUser> | AdminUser[]>("users");
  return unwrapPage(res);
}

export function createUser(body: CreateUserRequest): Promise<AdminUser> {
  return adminPost<AdminUser>("users", body);
}

export function updateUser(id: string, body: UpdateUserRequest): Promise<AdminUser> {
  return adminPatch<AdminUser>(`users/${id}`, body);
}

export function deleteUser(id: string): Promise<void> {
  return adminDelete<void>(`users/${id}`);
}

export function resetPassword(id: string, body: ResetPasswordRequest): Promise<void> {
  return adminPost<void>(`users/${id}/reset-password`, body);
}

export function setPin(id: string, body: SetPinRequest): Promise<void> {
  return adminPost<void>(`users/${id}/set-pin`, body);
}
