import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let db: FakeDb;
vi.mock("@/lib/supabase/server", () => ({ createAdminSupabase: () => createFakeSupabase(db) }));

let currentUser: any;
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: vi.fn(async () => currentUser),
  isAdmin: (role: string) => role === "owner" || role === "admin",
  isManagerOrAbove: (role: string) => ["owner", "admin", "manager"].includes(role),
}));

import { revalidatePath } from "next/cache";
import { listPayrollAdmins, setPayrollAccess } from "../../src/actions/payroll-access";

const ORG = "org-a";
const ADMIN = "e-admin";
const T1 = "e-target-1";
const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  currentUser = { orgId: ORG, employeeId: ADMIN, role: "admin", plan: "business", clerkUserId: "c" };
  db = {
    employees: [
      { id: ADMIN, org_id: ORG, first_name: "Ada", last_name: "Min", email: "a@x.com", role: "admin", status: "active", payroll_access: null },
      { id: T1, org_id: ORG, first_name: "Tia", last_name: "One", email: "t@x.com", role: "employee", status: "active", payroll_access: null },
      { id: "e-term", org_id: ORG, first_name: "Old", last_name: "Hand", email: null, role: "employee", status: "terminated", payroll_access: null },
      { id: "e-other", org_id: "org-b", first_name: "Oth", last_name: "Er", email: null, role: "employee", status: "active", payroll_access: null },
    ],
    payroll_audit_log: [],
  };
});

describe("setPayrollAccess", () => {
  it("refuses a Payroll Admin", async () => {
    currentUser = { orgId: ORG, employeeId: T1, role: "employee", payrollGrant: "manage", plan: "business", clerkUserId: "c" };
    const before = snapshot();
    expect(await setPayrollAccess(T1, "manage")).toEqual({ success: false, error: "Unauthorized" });
    expect(snapshot()).toBe(before);
  });

  it("refuses when the plan lacks payroll", async () => {
    currentUser = { ...currentUser, plan: "starter" };
    const before = snapshot();
    expect(await setPayrollAccess(T1, "manage")).toEqual({ success: false, error: "Payroll is available on the Business plan" });
    expect(snapshot()).toBe(before);
  });

  it("grants and audits once", async () => {
    const res = await setPayrollAccess(T1, "manage");
    expect(res).toEqual({ success: true, data: undefined });
    const row = db.employees.find((e: any) => e.id === T1);
    expect(row.payroll_access).toBe("manage");
    expect(row.payroll_access_granted_by).toBe(ADMIN);
    expect(row.payroll_access_granted_at).toBeTruthy();
    expect(db.payroll_audit_log).toHaveLength(1);
    expect(db.payroll_audit_log[0]).toMatchObject({
      org_id: ORG, entity: "payroll_access", entity_id: T1, action: "update",
      field: "payroll_access", old_value: null, new_value: "manage", reason: "granted", actor_employee_id: ADMIN,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/payroll");
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/employees");
  });

  it("revokes and audits", async () => {
    await setPayrollAccess(T1, "manage");
    const res = await setPayrollAccess(T1, null);
    expect(res.success).toBe(true);
    const row = db.employees.find((e: any) => e.id === T1);
    expect(row.payroll_access).toBeNull();
    expect(row.payroll_access_granted_by).toBeNull();
    expect(row.payroll_access_granted_at).toBeNull();
    expect(db.payroll_audit_log).toHaveLength(2);
    expect(db.payroll_audit_log[1]).toMatchObject({ old_value: "manage", new_value: null, reason: "revoked" });
  });

  it("repeat grant writes nothing", async () => {
    await setPayrollAccess(T1, "manage");
    const before = snapshot();
    expect(await setPayrollAccess(T1, "manage")).toMatchObject({ success: true });
    expect(snapshot()).toBe(before);
    expect(db.payroll_audit_log).toHaveLength(1);
  });

  it.each([["other org", "e-other"], ["terminated", "e-term"], ["missing", "nope"]])("%s -> Employee not found", async (_n, id) => {
    const before = snapshot();
    expect(await setPayrollAccess(id, "manage")).toEqual({ success: false, error: "Employee not found" });
    expect(snapshot()).toBe(before);
  });

  it("refuses an admin target", async () => {
    const before = snapshot();
    expect(await setPayrollAccess(ADMIN, "manage")).toEqual({ success: false, error: "Owners and admins already have full payroll access" });
    expect(snapshot()).toBe(before);
  });
});

describe("listPayrollAdmins", () => {
  it("returns only granted, non-terminated rows in the caller's org", async () => {
    db.employees.find((e: any) => e.id === T1).payroll_access = "manage";
    db.employees.find((e: any) => e.id === T1).payroll_access_granted_by = ADMIN;
    db.employees.find((e: any) => e.id === T1).payroll_access_granted_at = "2026-12-01T00:00:00Z";
    const t = db.employees.find((e: any) => e.id === "e-term"); t.payroll_access = "manage";
    const o = db.employees.find((e: any) => e.id === "e-other"); o.payroll_access = "manage";
    const res = await listPayrollAdmins();
    expect(res).toEqual({ success: true, data: [
      { employeeId: T1, name: "Tia One", email: "t@x.com", role: "employee", grantedAt: "2026-12-01T00:00:00Z", grantedByName: "Ada Min" },
    ] });
  });

  it("refuses non-admins", async () => {
    currentUser = { orgId: ORG, employeeId: T1, role: "manager", plan: "business", clerkUserId: "c" };
    expect(await listPayrollAdmins()).toEqual({ success: false, error: "Unauthorized" });
  });
});
