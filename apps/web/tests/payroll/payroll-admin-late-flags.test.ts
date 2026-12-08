import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

let db: FakeDb;
vi.mock("@/lib/supabase/server", () => ({ createAdminSupabase: () => createFakeSupabase(db) }));
vi.mock("@/lib/resend", () => ({
  resend: { emails: { send: vi.fn(async () => ({ data: { id: "x" } })) } },
  NOREPLY_EMAIL: "noreply@jambahr.com",
  FROM_EMAIL: "support@jambahr.com",
}));
vi.mock("@react-email/render", () => ({ render: vi.fn(async () => "<html/>") }));
vi.mock("@/lib/mobile/push", () => ({ sendPush: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let currentUser: any;
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: vi.fn(async () => currentUser),
  isAdmin: (r: string) => r === "owner" || r === "admin",
  isManagerOrAbove: (r: string) => ["owner", "admin", "manager"].includes(r),
}));

import { overrideLateFlag, getLateFlagsForMonth } from "../../src/actions/late-policy";
import { SELF_PAY_ERROR } from "../../src/lib/auth/require-payroll";

const ORG = "org-a";
const PA = "e-pa";
const OTHER = "e-other";
const MONTH = "2026-11";

const paUser = { orgId: ORG, employeeId: PA, role: "employee", payrollGrant: "manage", plan: "business", clerkUserId: "c" };
const plainManager = { orgId: ORG, employeeId: "m-1", role: "manager", plan: "business", clerkUserId: "c" };
const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  currentUser = paUser;
  db = {
    employees: [
      { id: PA, org_id: ORG, role: "employee", status: "active" },
      { id: OTHER, org_id: ORG, role: "employee", status: "active" },
    ],
    late_policies: [{ id: "pol-a", org_id: ORG }],
    late_policy_flags: [
      { id: "f-pa", org_id: ORG, policy_id: "pol-a", employee_id: PA, month: MONTH, late_days_count: 5, status: "flagged" },
      { id: "f-other", org_id: ORG, policy_id: "pol-a", employee_id: OTHER, month: MONTH, late_days_count: 4, status: "flagged" },
    ],
  };
});

describe("overrideLateFlag", () => {
  it("a Payroll Admin cannot waive their own flag (self-pay) and nothing changes", async () => {
    const before = snapshot();
    expect(await overrideLateFlag({ employeeId: PA, month: MONTH, reason: "mine" })).toEqual({
      success: false,
      error: SELF_PAY_ERROR,
    });
    expect(snapshot()).toBe(before);
  });

  it("a Payroll Admin can override another employee's flag", async () => {
    const res = await overrideLateFlag({ employeeId: OTHER, month: MONTH, reason: "train strike" });
    expect(res).toEqual({ success: true, data: undefined });
    const f = (db.late_policy_flags as any[]).find((x) => x.id === "f-other");
    expect(f.status).toBe("overridden");
    expect(f.override_by).toBe(PA);
  });

  it("an owner/admin is not self-guarded", async () => {
    currentUser = { ...paUser, role: "admin", payrollGrant: null };
    const res = await overrideLateFlag({ employeeId: PA, month: MONTH, reason: "ok" });
    expect(res).toEqual({ success: true, data: undefined });
  });

  it("a manager without a grant is refused and nothing changes", async () => {
    currentUser = plainManager;
    const before = snapshot();
    expect(await overrideLateFlag({ employeeId: OTHER, month: MONTH, reason: "x" })).toEqual({
      success: false,
      error: "Unauthorized",
    });
    expect(snapshot()).toBe(before);
  });
});

describe("getLateFlagsForMonth", () => {
  it("a Payroll Admin can read the month's flags", async () => {
    const res = await getLateFlagsForMonth(MONTH);
    expect(res.success).toBe(true);
    expect((res as any).data).toHaveLength(2);
  });

  it("a manager without a grant is refused", async () => {
    currentUser = plainManager;
    expect(await getLateFlagsForMonth(MONTH)).toEqual({ success: false, error: "Unauthorized" });
  });
});
