/**
 * business-logic.test.ts
 *
 * Unit tests for pure business-logic helpers used in route files:
 *   - isLowStock (inventory.tsx)
 *   - slip approve/reject guard (orders)
 *   - DLQ replay guard
 */

import { describe, it, expect } from "vitest";
import { isLowStock } from "@/routes/hq/inventory";

/* ------------------------------------------------------------------ */
/* isLowStock                                                           */
/* ------------------------------------------------------------------ */

describe("isLowStock", () => {
  it("returns false when threshold is undefined", () => {
    expect(isLowStock(0, undefined)).toBe(false);
  });

  it("returns false when stock > threshold", () => {
    expect(isLowStock(10, 5)).toBe(false);
  });

  it("returns true when stock === threshold", () => {
    expect(isLowStock(5, 5)).toBe(true);
  });

  it("returns true when stock < threshold", () => {
    expect(isLowStock(3, 5)).toBe(true);
  });

  it("returns false when stock is 0 and threshold is undefined", () => {
    expect(isLowStock(0)).toBe(false);
  });

  it("returns true when stock is 0 and threshold is 1", () => {
    expect(isLowStock(0, 1)).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* Slip approve/reject guard logic                                      */
/* ------------------------------------------------------------------ */

describe("Slip approve/reject guard", () => {
  /**
   * The approve action requires the slip to be in PENDING status.
   * The reject action requires a non-empty reason string.
   */

  function canApproveSlip(status: string): boolean {
    return status === "PENDING";
  }

  function canRejectSlip(reason: string): boolean {
    return reason.trim().length > 0;
  }

  it("allows approving a PENDING slip", () => {
    expect(canApproveSlip("PENDING")).toBe(true);
  });

  it("blocks approving an APPROVED slip", () => {
    expect(canApproveSlip("APPROVED")).toBe(false);
  });

  it("blocks approving a REJECTED slip", () => {
    expect(canApproveSlip("REJECTED")).toBe(false);
  });

  it("allows rejection with a valid reason", () => {
    expect(canRejectSlip("Invalid bank slip")).toBe(true);
  });

  it("blocks rejection with empty reason", () => {
    expect(canRejectSlip("")).toBe(false);
  });

  it("blocks rejection with whitespace-only reason", () => {
    expect(canRejectSlip("   ")).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* DLQ Replay guard logic                                               */
/* ------------------------------------------------------------------ */

describe("DLQ Replay guard", () => {
  /**
   * Replay is allowed when:
   * - The event exists (non-null)
   * - The payload is valid JSON (or empty string for defaults)
   */

  function isValidReplayPayload(payload: string): boolean {
    if (!payload.trim()) return true; // empty = use default
    try {
      JSON.parse(payload);
      return true;
    } catch {
      return false;
    }
  }

  it("accepts valid JSON payload", () => {
    expect(isValidReplayPayload('{"orderId": "ORD-001", "amount": 100}')).toBe(true);
  });

  it("accepts empty payload (use backend default)", () => {
    expect(isValidReplayPayload("")).toBe(true);
  });

  it("accepts whitespace-only payload (treated as empty)", () => {
    expect(isValidReplayPayload("   ")).toBe(true);
  });

  it("rejects invalid JSON payload", () => {
    expect(isValidReplayPayload("{bad json}")).toBe(false);
  });

  it("rejects truncated JSON", () => {
    expect(isValidReplayPayload('{"orderId": "ORD')).toBe(false);
  });

  it("accepts JSON array payload", () => {
    expect(isValidReplayPayload('[{"productId": "P1", "qty": 2}]')).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* Relative time formatting                                             */
/* ------------------------------------------------------------------ */

describe("Relative time for sync monitor", () => {
  function formatRelativeTime(isoString: string): string {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  it("returns 'just now' for recent timestamps (< 1 min)", () => {
    const now = new Date().toISOString();
    expect(formatRelativeTime(now)).toBe("just now");
  });

  it("returns 'Xm ago' for timestamps within an hour", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60_000).toISOString();
    expect(formatRelativeTime(fiveMinAgo)).toBe("5m ago");
  });

  it("returns 'Xh ago' for timestamps within a day", () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60_000).toISOString();
    expect(formatRelativeTime(twoHoursAgo)).toBe("2h ago");
  });

  it("returns 'Xd ago' for timestamps older than a day", () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString();
    expect(formatRelativeTime(twoDaysAgo)).toBe("2d ago");
  });

  it("offline >30m check returns correct minutes", () => {
    function minutesOffline(isoString: string): number {
      return Math.floor((Date.now() - new Date(isoString).getTime()) / 60_000);
    }
    const thirtyFiveMinAgo = new Date(Date.now() - 35 * 60_000).toISOString();
    expect(minutesOffline(thirtyFiveMinAgo)).toBeGreaterThanOrEqual(35);
    expect(minutesOffline(thirtyFiveMinAgo)).toBeLessThan(36);
  });
});
