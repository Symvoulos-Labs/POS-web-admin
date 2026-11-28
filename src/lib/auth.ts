/**
 * auth.ts — Staff JWT storage, role extraction & logout.
 *
 * Roles in the admin portal:
 *   ROLE_SUPER_ADMIN  — full access (branches, settings, sync-monitor, dead-letter, catalog, inventory, reports, orders)
 *   ROLE_HQ_ADMIN     — HQ-scoped access (catalog, inventory, reports, orders)
 */

export type AdminRole = "ROLE_SUPER_ADMIN" | "ROLE_HQ_ADMIN";

export interface AuthUser {
  id: string | number;
  username: string;
  fullName: string;
  roles: AdminRole[];
  token: string;
}

const TOKEN_KEY = "admin_jwt";
const USER_KEY = "admin_user";

/** Decode JWT payload (no signature verification — handled by backend). */
function decodePayload(token: string): Record<string, unknown> {
  try {
    const [, payloadB64] = token.split(".");
    if (!payloadB64) return {};
    const json = atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Normalize backend role names (e.g. SUPER_ADMIN -> ROLE_SUPER_ADMIN). */
export function normalizeAdminRole(role: string): AdminRole | null {
  if (role === "ROLE_SUPER_ADMIN" || role === "SUPER_ADMIN") {
    return "ROLE_SUPER_ADMIN";
  }
  if (role === "ROLE_HQ_ADMIN" || role === "HQ_ADMIN") {
    return "ROLE_HQ_ADMIN";
  }
  return null;
}

/** Extract roles from a JWT (expects `roles` or `authorities` claim as string[]). */
export function extractRoles(token: string): AdminRole[] {
  const payload = decodePayload(token);
  const raw =
    (payload["roles"] as string[] | undefined) ??
    (payload["authorities"] as string[] | undefined) ??
    [];
  return raw
    .map(normalizeAdminRole)
    .filter((r): r is AdminRole => r !== null);
}

/** Check if the token is expired. */
export function isTokenExpired(token: string): boolean {
  const payload = decodePayload(token);
  const exp = payload["exp"] as number | undefined;
  if (exp === undefined) return false;
  return Date.now() / 1000 > exp;
}

/** Persist auth after a successful login response. */
export function saveAuth(user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, user.token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Retrieve the stored auth user (null if not logged in or token expired). */
export function getAuth(): AuthUser | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const userRaw = localStorage.getItem(USER_KEY);
  if (!token || !userRaw) return null;
  if (isTokenExpired(token)) {
    clearAuth();
    return null;
  }
  try {
    return JSON.parse(userRaw) as AuthUser;
  } catch {
    return null;
  }
}

/** Remove stored auth (logout). */
export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Returns true if the user has at least one of the required roles. */
export function hasRole(user: AuthUser | null, ...roles: AdminRole[]): boolean {
  if (!user) return false;
  return roles.some((r) => user.roles.includes(r));
}

/** Convenience check: is the user a Super Admin? */
export function isSuperAdmin(user: AuthUser | null): boolean {
  return hasRole(user, "ROLE_SUPER_ADMIN");
}
