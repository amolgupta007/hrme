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

import { revalidatePath } from "next/cache";
import { savePayrollSettings } from "../../src/actions/payroll-config";
import { savePayslipDetails } from "../../src/actions/payslip-settings";
import { saveSalaryRevision, deleteSalaryRevision } from "../../src/actions/payroll-salary";
import { upsertSalaryStructureConfig, getSalaryStructureConfig } from "../../src/actions/payroll";
import { SELF_PAY_ERROR } from "../../src/lib/auth/require-payroll";

const ORG = "org-a";
const EMP2 = "20000000-0000-4000-8000-000000000002";
const PA = "20000000-0000-4000-8000-0000000000aa";
const REV = "30000000-0000-4000-8000-000000000001";

const paUser = { orgId: ORG, employeeId: PA, role: "employee", payrollGrant: "manage", plan: "business", clerkUserId: "c" };
const plainManager = { orgId: ORG, employeeId: "m-1", role: "manager", plan: "business", clerkUserId: "c" };

const ratio = { basic_pct: 40, hra_pct_metro: 50, hra_pct_non_metro: 40, gratuity_pct: 4.81, effective_from: "2026-10-01" };
const settings = {
  effectiveFromMonth: "2026-10", inputMode: "gross_first", dayBasis: "calendar_days", fixedDays: null, lopSource: "unpaid_leave", lopTreatment: "prorate", prorateJoinersLeavers: true,
  lineRounding: "rupee", netRounding: "rupee",
};
const details = {
  legalName: "Acme", addressLines: ["1 Road"], website: "", email: "", gstin: "", pan: "", tan: "",
  pfCode: "", esiCode: "", queryLine: "", showEmployerContributions: false,
};

const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  currentUser = paUser;
  db = {
    organizations: [{ id: ORG, address: null, gstin: null, pan: null, tan: null, pf_establishment_code: null, esi_code: null, settings: {} }],
    employees: [
      { id: EMP2, org_id: ORG, status: "active", employment_type: "full_time", gender: "male", date_of_joining: "2024-01-01" },
      { id: PA, org_id: ORG, status: "active", employment_type: "full_time", gender: "male", date_of_joining: "2024-01-01" },
    ],
    payroll_settings: [], payroll_components: [], statutory_rules: [], salary_structure_config: [],
    employee_salary_revisions: [{ id: REV, org_id: ORG, employee_id: PA, effective_from_month: "2026-10", monthly_gross: 1, annual_ctc: 12 }],
    payroll_runs: [], payroll_audit_log: [],
  };
});

describe("settings actions accept Payroll Admins", () => {
  it.each([
    ["savePayrollSettings", () => savePayrollSettings(settings as any)],
    ["savePayslipDetails", () => savePayslipDetails(details)],
    ["upsertSalaryStructureConfig", () => upsertSalaryStructureConfig(ratio)],
  ])("%s: manager without a grant is refused and nothing changes", async (_n, call) => {
    currentUser = plainManager;
    const before = snapshot();
    const res = await call();
    expect(res).toEqual({ success: false, error: "Unauthorized" });
    expect(snapshot()).toBe(before);
  });

  it.each([
    ["savePayrollSettings", () => savePayrollSettings(settings as any)],
    ["savePayslipDetails", () => savePayslipDetails(details)],
    ["upsertSalaryStructureConfig", () => upsertSalaryStructureConfig(ratio)],
  ])("%s: employee with a manage grant succeeds", async (_n, call) => {
    const res = await call();
    expect(res).toMatchObject({ success: true });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard/payroll");
  });

  it("a plan without payroll is refused even with a grant", async () => {
    currentUser = { ...paUser, plan: "growth" };
    expect(await upsertSalaryStructureConfig(ratio)).toEqual({ success: false, error: "Payroll is available on the Business plan" });
  });

  it("getSalaryStructureConfig: a no-grant manager is refused, a grant holder reads", async () => {
    currentUser = plainManager;
    expect(await getSalaryStructureConfig()).toMatchObject({ success: false });
    currentUser = paUser;
    expect(await getSalaryStructureConfig()).toMatchObject({ success: true });
  });
});

describe("self-pay guard", () => {
  const rev = (employeeId: string) => ({
    employeeId, effectiveFromMonth: "2026-10", monthlyGross: 50000, annualCtc: null, taxRegime: "new", declaredDeductionsAnnual: 0, ptState: null, overrides: {}, reason: "x",
  });

  it("saveSalaryRevision for themselves is blocked and writes nothing", async () => {
    const before = snapshot();
    const res = await saveSalaryRevision(rev(PA) as any);
    expect(res).toEqual({ success: false, error: SELF_PAY_ERROR });
    expect(snapshot()).toBe(before);
  });

  it("saveSalaryRevision for someone else is not blocked by the self-pay guard", async () => {
    const res = await saveSalaryRevision(rev(EMP2) as any);
    expect((res as any).error).not.toBe(SELF_PAY_ERROR);
  });

  it("deleteSalaryRevision on their own revision is blocked, row kept", async () => {
    const res = await deleteSalaryRevision({ revisionId: REV });
    expect(res).toEqual({ success: false, error: SELF_PAY_ERROR });
    expect(db.employee_salary_revisions).toHaveLength(1);
  });

  it("an owner may change their own pay (not blocked)", async () => {
    currentUser = { orgId: ORG, employeeId: PA, role: "owner", plan: "business", clerkUserId: "c" };
    const res = await deleteSalaryRevision({ revisionId: REV });
    expect(res).toMatchObject({ success: true });
    expect(db.employee_salary_revisions).toHaveLength(0);
  });
});
