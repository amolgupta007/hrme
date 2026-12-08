import { describe, it, expect, vi, beforeEach } from "vitest";

const getCurrentUser = vi.fn();
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: (...a: unknown[]) => getCurrentUser(...a),
  isAdmin: (r: string) => r === "owner" || r === "admin",
  isManagerOrAbove: (r: string) => ["owner", "admin", "manager"].includes(r),
}));

import {
  requirePayrollManager,
  requirePayrollViewer,
  selfPayBlocked,
  SELF_PAY_ERROR,
} from "@/lib/auth/require-payroll";

const u = (o: Record<string, unknown>) => ({
  orgId: "o1",
  employeeId: "e1",
  clerkUserId: "c1",
  plan: "business",
  ...o,
});

beforeEach(() => getCurrentUser.mockReset());

describe("require-payroll", () => {
  it("admin without grant field or plan field is ok", async () => {
    getCurrentUser.mockResolvedValue({ orgId: "o1", employeeId: "e1", role: "admin", clerkUserId: "c" });
    const r = await requirePayrollManager();
    expect(r).toMatchObject({ ok: true, access: "manage" });
  });
  it("admin on business ok", async () => {
    getCurrentUser.mockResolvedValue(u({ role: "admin" }));
    expect((await requirePayrollManager()).ok).toBe(true);
  });
  it("employee with manage grant ok", async () => {
    getCurrentUser.mockResolvedValue(u({ role: "employee", payrollGrant: "manage" }));
    expect(await requirePayrollManager()).toMatchObject({ ok: true, access: "manage" });
  });
  it("manager without grant refused", async () => {
    getCurrentUser.mockResolvedValue(u({ role: "manager" }));
    expect(await requirePayrollManager()).toEqual({ ok: false, error: "Unauthorized" });
    expect(await requirePayrollViewer()).toEqual({ ok: false, error: "Unauthorized" });
  });
  it("view grant: viewer ok, manager refused", async () => {
    getCurrentUser.mockResolvedValue(u({ role: "employee", payrollGrant: "view" }));
    expect(await requirePayrollManager()).toEqual({ ok: false, error: "Unauthorized" });
    expect(await requirePayrollViewer()).toMatchObject({ ok: true, access: "view" });
  });
  it("admin on growth gets plan error", async () => {
    getCurrentUser.mockResolvedValue(u({ role: "admin", plan: "growth" }));
    expect(await requirePayrollManager()).toEqual({
      ok: false,
      error: "Payroll is available on the Business plan",
    });
  });
  it("null user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await requirePayrollManager()).toEqual({ ok: false, error: "Not authenticated" });
  });
  it("selfPayBlocked", () => {
    expect(selfPayBlocked(u({ role: "employee", payrollGrant: "manage" }) as any, "e1")).toBe(SELF_PAY_ERROR);
    expect(selfPayBlocked(u({ role: "employee", payrollGrant: "manage" }) as any, "e2")).toBeNull();
    expect(selfPayBlocked(u({ role: "admin" }) as any, "e1")).toBeNull();
  });
});
