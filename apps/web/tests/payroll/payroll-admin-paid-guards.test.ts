import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@vercel/functions", () => ({ waitUntil: vi.fn() }));
vi.mock("@/lib/payroll/payslip-email", () => ({ sendRunPayslips: vi.fn(async () => ({ sent: 0, failed: 0 })) }));

let db: FakeDb;
vi.mock("@/lib/supabase/server", () => ({ createAdminSupabase: () => createFakeSupabase(db) }));

let currentUser: any;
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: vi.fn(async () => currentUser),
  isAdmin: (role: string) => role === "owner" || role === "admin",
  isManagerOrAbove: (role: string) => ["owner", "admin", "manager"].includes(role),
}));

import { markPayrollPaid, removePayrollLineItem } from "../../src/actions/payroll";

const ORG = "org-a";
const PA = "20000000-0000-4000-8000-0000000000aa";
const RUN = "10000000-0000-4000-8000-000000000001";
const RAZORPAYX_ERROR = "Payouts for this company go through RazorpayX — an owner or admin sends them.";

const paUser = { orgId: ORG, employeeId: PA, role: "employee", payrollGrant: "manage", plan: "business", clerkUserId: "c" };
const adminUser = { orgId: ORG, employeeId: "adm", role: "admin", plan: "business", clerkUserId: "c" };
const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  currentUser = paUser;
  db = {
    payroll_runs: [{ id: RUN, org_id: ORG, month: "2026-11", status: "processed", working_days: 26 }],
    payroll_entries: [],
    payroll_line_items: [{ id: "li-orphan", org_id: ORG, payroll_entry_id: "missing-entry" }],
    razorpayx_credentials: [],
  };
});

describe("markPayrollPaid with RazorpayX", () => {
  it("a Payroll Admin cannot mark paid when the org pays through RazorpayX; nothing changes", async () => {
    db.razorpayx_credentials = [{ id: "rx-1", org_id: ORG }];
    const before = snapshot();
    expect(await markPayrollPaid(RUN)).toEqual({ success: false, error: RAZORPAYX_ERROR });
    expect(snapshot()).toBe(before);
  });

  it("an owner/admin can still mark paid when RazorpayX is connected", async () => {
    db.razorpayx_credentials = [{ id: "rx-1", org_id: ORG }];
    currentUser = adminUser;
    expect(await markPayrollPaid(RUN)).toEqual({ success: true, data: undefined });
    expect((db.payroll_runs as any[])[0].status).toBe("paid");
  });

  it("another org's RazorpayX connection does not block a Payroll Admin", async () => {
    db.razorpayx_credentials = [{ id: "rx-b", org_id: "org-b" }];
    expect(await markPayrollPaid(RUN)).toEqual({ success: true, data: undefined });
    expect((db.payroll_runs as any[])[0].status).toBe("paid");
  });

  it("a Payroll Admin can mark paid when RazorpayX is not connected", async () => {
    expect(await markPayrollPaid(RUN)).toEqual({ success: true, data: undefined });
    expect((db.payroll_runs as any[])[0].paid_by).toBe(PA);
  });
});

describe("removePayrollLineItem", () => {
  it("returns 'Entry not found' when the line item's entry is gone", async () => {
    const before = snapshot();
    expect(await removePayrollLineItem("li-orphan")).toEqual({ success: false, error: "Entry not found" });
    expect(snapshot()).toBe(before);
  });
});
