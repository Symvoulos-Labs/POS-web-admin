/**
 * api.ts — Authenticated fetch wrapper for Central Backend.
 *
 * Base paths used:
 *   /api/v1/auth/**      — login (no auth header required)
 *   /api/v1/admin/**     — HQ/Super Admin operations (Bearer JWT required)
 *
 * During dev, /api is proxied to CENTRAL_API_URL via vite.config.ts.
 */

import { getAuth, clearAuth } from "./auth";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(
  /\/+$/,
  "",
);

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Login payload sent to POST /api/v1/auth/login */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Login response from Central Backend (AuthResponse.java) */
export interface LoginResponse {
  token: string;
  tokenType: string;
  userId: string;
  username: string;
  fullName: string;
  role: string;
  branchId: string | null;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const auth = getAuth();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (auth) {
    headers["Authorization"] = `Bearer ${auth.token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    clearAuth();
    window.location.href = "/login";
    throw new ApiError(401, "Session expired. Please log in again.");
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string; error?: string };
      message = body.message ?? body.error ?? message;
    } catch {
      /* ignore parse errors */
    }
    throw new ApiError(res.status, message);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

/** POST /api/v1/auth/login — no auth header needed. */
export async function login(payload: LoginRequest): Promise<LoginResponse> {
  return request<LoginResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** GET /api/v1/admin/<path> */
export function adminGet<T>(path: string): Promise<T> {
  return request<T>(`/api/v1/admin/${path}`);
}

/** POST /api/v1/admin/<path> */
export function adminPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(`/api/v1/admin/${path}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** PATCH /api/v1/admin/<path> */
export function adminPatch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(`/api/v1/admin/${path}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/** PUT /api/v1/admin/<path> */
export function adminPut<T>(path: string, body: unknown): Promise<T> {
  return request<T>(`/api/v1/admin/${path}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** DELETE /api/v1/admin/<path> */
export function adminDelete<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(`/api/v1/admin/${path}`, {
    method: "DELETE",
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

/** Spring Data Page<T> envelope */
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

/** Unwrap a Spring Data Page<T> or return an existing array as-is */
export function unwrapPage<T>(res: PageResponse<T> | T[]): T[] {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.content)) return res.content;
  return [];
}
