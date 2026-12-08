import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@vercel/functions", () => ({ waitUntil: (p: Promise<unknown>) => p }));

let db: FakeDb;
vi.mock("@/lib/supabase/server", () => ({ createAdminSupabase: () => createFakeSupabase(db) }));

let currentUser: any;
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: vi.fn(async () => currentUser),
  isAdmin: (role: string) => role === "owner" || role === "admin",
  isManagerOrAbove: (role: string) => ["owner", "admin", "manager"].includes(role),
}));

import {
  createPayrollRun, deletePayrollRun, getPayrollRuns, updatePayrollEntry,
  addPayrollLineItem, removePayrollLineItem, upsertSalaryStructure, deleteSalaryStructure,
} from "../../src/actions/payroll";
import { SELF_PAY_ERROR } from "../../src/lib/auth/require-payroll";

const ORG = "org-a";
const PA = "20000000-0000-4000-8000-0000000000aa";
const EMP2 = "20000000-0000-4000-8000-000000000002";
const RUN = "10000000-0000-4000-8000-000000000001";
const E_PA = "40000000-0000-4000-8000-0000000000aa";
const E_OTHER = "40000000-0000-4000-8000-000000000002";
const LI_PA = "50000000-0000-4000-8000-0000000000aa";

const paUser = { orgId: ORG, employeeId: PA, role: "employee", payrollGrant: "manage", plan: "business", clerkUserId: "c" };
const viewUser = { ...paUser, payrollGrant: "view" };
const plainManager = { orgId: ORG, employeeId: "m-1", role: "manager", plan: "business", clerkUserId: "c" };

const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  currentUser = paUser;
  db = {
    payroll_runs: [{ id: RUN, org_id: ORG, month: "2026-11", status: "draft", working_days: 26 }],
    payroll_entries: [
      { id: E_PA, org_id: ORG, payroll_run_id: RUN, employee_id: PA, net_pay: 1, lop_days: 0 },
      { id: E_OTHER, org_id: ORG, payroll_run_id: RUN, employee_id: EMP2, net_pay: 1, lop_days: 0 },
    ],
    payroll_line_items: [{ id: LI_PA, org_id: ORG, payroll_entry_id: E_PA }],
    salary_structures: [{ id: "s1", org_id: ORG, employee_id: PA, ctc: 1 }],
    disbursement_batches: [], payroll_audit_log: [], employees: [], salary_structure_config: [],
  };
});

describe("run guards", () => {
  it("(a) manager without a grant is refused and nothing changes", async () => {
    currentUser = plainManager;
    const before = snapshot();
    expect(await createPayrollRun({ month: "2026-12", working_days: 26 } as any)).toEqual({ success: false, error: "Unauthorized" });
    expect(await deletePayrollRun(RUN)).toEqual({ success: false, error: "Unauthorized" });
    expect(snapshot()).toBe(before);
  });

  it("(b) Payroll Admin can delete a draft; audit actor is their employeeId", async () => {
    const res = await deletePayrollRun(RUN);
    expect(res).toMatchObject({ success: true });
    expect(db.payroll_runs).toHaveLength(0);
    expect((db.payroll_audit_log as any[])[0].actor_employee_id).toBe(PA);
  });

  it("(c) updatePayrollEntry: own entry -> SELF_PAY_ERROR, other's entry passes the guard", async () => {
    const before = snapshot();
    expect(await updatePayrollEntry(E_PA, { lop_days: 1 })).toEqual({ success: false, error: SELF_PAY_ERROR });
    expect(snapshot()).toBe(before);
    const res = await updatePayrollEntry(E_OTHER, { lop_days: 1 });
    expect((res as any).error).not.toBe(SELF_PAY_ERROR);
    expect((res as any).error).not.toBe("Unauthorized");
  });

  it("(d) addPayrollLineItem on own entry -> SELF_PAY_ERROR", async () => {
    const before = snapshot();
    const res = await addPayrollLineItem({ payroll_entry_id: E_PA, category: "allowance", label: "x", amount: 100, taxable: true } as any);
    expect(res).toEqual({ success: false, error: SELF_PAY_ERROR });
    expect(snapshot()).toBe(before);
  });

  it("removePayrollLineItem on own entry -> SELF_PAY_ERROR", async () => {
    const before = snapshot();
    expect(await removePayrollLineItem(LI_PA)).toEqual({ success: false, error: SELF_PAY_ERROR });
    expect(snapshot()).toBe(before);
  });

  it("own salary structure cannot be changed or deleted", async () => {
    const before = snapshot();
    expect(await deleteSalaryStructure(PA)).toEqual({ success: false, error: SELF_PAY_ERROR });
    const res = await upsertSalaryStructure({ employee_id: PA, ctc: 1200000, state: "Maharashtra", is_metro: true, include_hra: true, effective_from: "2026-11-01" } as any);
    expect(res).toEqual({ success: false, error: SELF_PAY_ERROR });
    expect(snapshot()).toBe(before);
  });

  it("(e) view grant reads runs but cannot delete", async () => {
    currentUser = viewUser;
    expect(await getPayrollRuns()).toMatchObject({ success: true });
    const before = snapshot();
    expect(await deletePayrollRun(RUN)).toEqual({ success: false, error: "Unauthorized" });
    expect(snapshot()).toBe(before);
  });
});
