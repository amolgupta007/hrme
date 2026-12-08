import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let db: FakeDb;
// Mimic PostgREST: `.eq(col, null)` serialises to eq.null and never matches SQL NULL.
// `noMatchEmployeeUpdates` simulates a concurrent change (employees update hits no row).
let noMatchEmployeeUpdates = false;
vi.mock("@/lib/supabase/server", () => ({
  createAdminSupabase: () => {
    const sb: any = createFakeSupabase(db);
    const from = sb.from.bind(sb);
    sb.from = (table: string) => {
      const b: any = from(table);
      const eq = b.eq.bind(b);
      b.eq = (c: string, v: any) => eq(c, v === null ? "__eq.null__" : v);
      const update = b.update.bind(b);
      b.update = (p: any) => {
        const r = update(p);
        return noMatchEmployeeUpdates && table === "employees" ? eq("id", "__none__") : r;
      };
      return b;
    };
    return sb;
  },
}));

let currentUser: any;
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: vi.fn(async () => currentUser),
  isAdmin: (role: string) => role === "owner" || role === "admin",
  isManagerOrAbove: (role: string) => ["owner", "admin", "manager"].includes(role),
}));

let failAudit = false;
vi.mock("@/lib/payroll/engine-config", async (orig) => {
  const m: any = await orig();
  return { ...m, writePayrollAudit: vi.fn(async (...a: any[]) => (failAudit ? "audit boom" : m.writePayrollAudit(...a))) };
});

import { revalidatePath } from "next/cache";
import { listPayrollAdmins, setPayrollAccess } from "../../src/actions/payroll-access";

const ORG = "org-a";
const ADMIN = "e-admin";
const T1 = "e-target-1";
const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  failAudit = false;
  noMatchEmployeeUpdates = false;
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

  it("rolls the row back when the audit write fails", async () => {
    await setPayrollAccess(T1, "manage");
    const row = db.employees.find((e: any) => e.id === T1);
    const before = { ...row };
    const logLen = db.payroll_audit_log.length;
    failAudit = true;
    expect(await setPayrollAccess(T1, null)).toEqual({ success: false, error: "audit boom" });
    expect(db.employees.find((e: any) => e.id === T1)).toMatchObject({
      payroll_access: "manage", payroll_access_granted_by: before.payroll_access_granted_by, payroll_access_granted_at: before.payroll_access_granted_at,
    });
    expect(db.payroll_audit_log).toHaveLength(logLen);
    // grant path too
    const t = db.employees.find((e: any) => e.id === "e-term"); t.status = "active";
    expect(await setPayrollAccess("e-term", "manage")).toMatchObject({ success: false });
    expect(db.employees.find((e: any) => e.id === "e-term").payroll_access).toBeNull();
  });

  it("zero-row conditional update -> changed meanwhile, no audit", async () => {
    noMatchEmployeeUpdates = true;
    const before = snapshot();
    expect(await setPayrollAccess(T1, "manage")).toEqual({
      success: false, error: "Payroll access changed meanwhile — refresh and try again",
    });
    expect(snapshot()).toBe(before);
  });

  it("rejects an unsupported value with no write", async () => {
    const before = snapshot();
    expect(await setPayrollAccess(T1, "view" as any)).toEqual({ success: false, error: "Invalid access" });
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

  it("lists only manage grants on manager/employee rows (not 'view', not admins promoted from PA)", async () => {
    (db.employees as any[]).find((e: any) => e.id === T1)!.payroll_access = "manage";
    db.employees.push(
      { id: "e-view", org_id: ORG, first_name: "Vi", last_name: "Ew", email: null, role: "employee", status: "active", payroll_access: "view" },
      { id: "e-mgr", org_id: ORG, first_name: "Ma", last_name: "Nager", email: null, role: "manager", status: "active", payroll_access: "manage" },
      { id: "e-promoted", org_id: ORG, first_name: "Pro", last_name: "Moted", email: null, role: "admin", status: "active", payroll_access: "manage" },
      { id: "e-owner", org_id: ORG, first_name: "Ow", last_name: "Ner", email: null, role: "owner", status: "active", payroll_access: "manage" },
    );
    const res = await listPayrollAdmins();
    expect(res.success).toBe(true);
    expect((res as any).data.map((r: any) => r.employeeId).sort()).toEqual(["e-mgr", T1].sort());
  });

  it("refuses non-admins", async () => {
    currentUser = { orgId: ORG, employeeId: T1, role: "manager", plan: "business", clerkUserId: "c" };
    expect(await listPayrollAdmins()).toEqual({ success: false, error: "Unauthorized" });
  });
});
