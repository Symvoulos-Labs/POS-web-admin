/**
 * route-guards.test.ts
 *
 * Unit tests for auth.ts role-check helpers that back the TanStack Router
 * beforeLoad guards in router.tsx.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  extractRoles,
  isTokenExpired,
  hasRole,
  isSuperAdmin,
  saveAuth,
  getAuth,
  clearAuth,
  type AdminRole,
  type AuthUser,
} from "@/lib/auth";

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** Build a minimal JWT (no signature) with the given payload. */
function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

function makeUser(roles: AdminRole[], token?: string): AuthUser {
  const t = token ?? makeJwt({ roles, exp: Math.floor(Date.now() / 1000) + 3600 });
  return { id: 1, username: "admin", fullName: "Admin User", roles, token: t };
}

/* ------------------------------------------------------------------ */
/* extractRoles                                                         */
/* ------------------------------------------------------------------ */

describe("extractRoles", () => {
  it("extracts ROLE_SUPER_ADMIN from roles claim", () => {
    const token = makeJwt({ roles: ["ROLE_SUPER_ADMIN"] });
    expect(extractRoles(token)).toEqual(["ROLE_SUPER_ADMIN"]);
  });

  it("extracts ROLE_HQ_ADMIN from roles claim", () => {
    const token = makeJwt({ roles: ["ROLE_HQ_ADMIN"] });
    expect(extractRoles(token)).toEqual(["ROLE_HQ_ADMIN"]);
  });

  it("normalizes unprefixed SUPER_ADMIN and HQ_ADMIN claims", () => {
    const token = makeJwt({ roles: ["SUPER_ADMIN", "HQ_ADMIN"] });
    expect(extractRoles(token)).toEqual(["ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN"]);
  });

  it("extracts roles from authorities claim as fallback", () => {
    const token = makeJwt({ authorities: ["ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN"] });
    expect(extractRoles(token)).toHaveLength(2);
  });

  it("filters out non-admin roles (e.g. ROLE_CASHIER)", () => {
    const token = makeJwt({ roles: ["ROLE_CASHIER", "ROLE_HQ_ADMIN"] });
    expect(extractRoles(token)).toEqual(["ROLE_HQ_ADMIN"]);
  });

  it("returns [] for a token with no matching roles", () => {
    const token = makeJwt({ roles: ["ROLE_CASHIER"] });
    expect(extractRoles(token)).toEqual([]);
  });

  it("returns [] for a malformed token", () => {
    expect(extractRoles("not-a-jwt")).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* isTokenExpired                                                       */
/* ------------------------------------------------------------------ */

describe("isTokenExpired", () => {
  it("returns false when exp is in the future", () => {
    const token = makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    expect(isTokenExpired(token)).toBe(false);
  });

  it("returns true when exp is in the past", () => {
    const token = makeJwt({ exp: Math.floor(Date.now() / 1000) - 1 });
    expect(isTokenExpired(token)).toBe(true);
  });

  it("returns false when no exp claim is present", () => {
    const token = makeJwt({ sub: "admin" });
    expect(isTokenExpired(token)).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* hasRole / isSuperAdmin                                               */
/* ------------------------------------------------------------------ */

describe("hasRole", () => {
  it("returns true when user has the required role", () => {
    const user = makeUser(["ROLE_SUPER_ADMIN"]);
    expect(hasRole(user, "ROLE_SUPER_ADMIN")).toBe(true);
  });

  it("returns true when user has any of the required roles", () => {
    const user = makeUser(["ROLE_HQ_ADMIN"]);
    expect(hasRole(user, "ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN")).toBe(true);
  });

  it("returns false when user has none of the required roles", () => {
    const user = makeUser(["ROLE_HQ_ADMIN"]);
    expect(hasRole(user, "ROLE_SUPER_ADMIN")).toBe(false);
  });

  it("returns false for null user", () => {
    expect(hasRole(null, "ROLE_SUPER_ADMIN")).toBe(false);
  });
});

describe("isSuperAdmin", () => {
  it("returns true for ROLE_SUPER_ADMIN", () => {
    expect(isSuperAdmin(makeUser(["ROLE_SUPER_ADMIN"]))).toBe(true);
  });

  it("returns false for ROLE_HQ_ADMIN only", () => {
    expect(isSuperAdmin(makeUser(["ROLE_HQ_ADMIN"]))).toBe(false);
  });

  it("returns false for null", () => {
    expect(isSuperAdmin(null)).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* Route-guard scenarios (simulating beforeLoad logic)                  */
/* ------------------------------------------------------------------ */

describe("route guard: /super-admin/** (ROLE_SUPER_ADMIN only)", () => {
  it("allows SUPER_ADMIN access", () => {
    const user = makeUser(["ROLE_SUPER_ADMIN"]);
    expect(isSuperAdmin(user)).toBe(true);
  });

  it("blocks HQ_ADMIN from super-admin routes", () => {
    const user = makeUser(["ROLE_HQ_ADMIN"]);
    expect(isSuperAdmin(user)).toBe(false);
  });
});

describe("route guard: /hq/** and /orders/** (SUPER_ADMIN | HQ_ADMIN)", () => {
  it("allows SUPER_ADMIN", () => {
    const user = makeUser(["ROLE_SUPER_ADMIN"]);
    expect(hasRole(user, "ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN")).toBe(true);
  });

  it("allows HQ_ADMIN", () => {
    const user = makeUser(["ROLE_HQ_ADMIN"]);
    expect(hasRole(user, "ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN")).toBe(true);
  });

  it("blocks unauthenticated user (null)", () => {
    expect(hasRole(null, "ROLE_SUPER_ADMIN", "ROLE_HQ_ADMIN")).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* saveAuth / getAuth / clearAuth                                       */
/* ------------------------------------------------------------------ */

describe("auth persistence", () => {
  beforeEach(() => clearAuth());
  afterEach(() => clearAuth());

  it("saveAuth and getAuth round-trip", () => {
    const user = makeUser(["ROLE_SUPER_ADMIN"]);
    saveAuth(user);
    expect(getAuth()).toMatchObject({ username: "admin", roles: ["ROLE_SUPER_ADMIN"] });
  });

  it("getAuth returns null when nothing stored", () => {
    expect(getAuth()).toBeNull();
  });

  it("clearAuth removes the stored user", () => {
    const user = makeUser(["ROLE_HQ_ADMIN"]);
    saveAuth(user);
    clearAuth();
    expect(getAuth()).toBeNull();
  });

  it("getAuth returns null and clears storage when token is expired", () => {
    const expiredToken = makeJwt({
      roles: ["ROLE_SUPER_ADMIN"],
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    const user = makeUser(["ROLE_SUPER_ADMIN"], expiredToken);
    saveAuth(user);
    expect(getAuth()).toBeNull();
    // Storage should be cleared
    expect(localStorage.getItem("admin_jwt")).toBeNull();
  });
});
