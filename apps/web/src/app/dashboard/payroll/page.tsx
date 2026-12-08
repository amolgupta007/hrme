import { getCurrentUser } from "@/lib/current-user";
import { UpgradeGate } from "@/components/layout/upgrade-gate";
import { hasFeature } from "@/config/plans";
import { isAdmin } from "@/lib/current-user";
import { canManagePayroll, isPayrollAdminOnly } from "@jambahr/shared/auth/payroll-access";
import { listEmployees } from "@/actions/employees";
import {
  getSalaryStructures,
  getSalaryStructureConfig,
  getPayrollRuns,
  getMyPayslips,
  getMyCompensation,
  getMyEngineCompensation,
} from "@/actions/payroll";
import { PayrollClient } from "@/components/payroll/payroll-client";
import { createAdminSupabase } from "@/lib/supabase/server";
import { getRazorpayXCredentials } from "@/actions/razorpayx-credentials";
import { hasRazorpayXConnected } from "@/lib/payroll/razorpayx-status";
import { getLateFlagsForMonth } from "@/actions/late-policy";
import { loadPayrollConfig } from "@/lib/payroll/engine-config";
import { currentPayMonthIST } from "@jambahr/shared/payroll/engine";

export default async function PayrollPage() {
  const userCtx = await getCurrentUser();
  const plan = userCtx?.plan ?? "starter";

  if (!hasFeature(plan, "payroll", userCtx?.customFeatures ?? null)) {
    return <UpgradeGate feature="Payroll & Compensation" requiredPlan="business" currentPlan={plan} />;
  }

  const adminUser = userCtx ? canManagePayroll(userCtx.payrollAccess) : false;
  const ownerAdmin = userCtx ? isAdmin(userCtx.role) : false;

  const paOnly = userCtx ? isPayrollAdminOnly({ role: userCtx.role, access: userCtx.payrollAccess }) : false;

  const [empResult, salaryResult, runsResult, mySlipsResult, myCompResult, configResult, credsResult, rxConnected] = await Promise.all([
    listEmployees(),
    adminUser ? getSalaryStructures() : Promise.resolve({ success: true as const, data: [] }),
    adminUser ? getPayrollRuns() : Promise.resolve({ success: true as const, data: [] }),
    getMyPayslips(),
    getMyCompensation(),
    adminUser ? getSalaryStructureConfig() : Promise.resolve({ success: true as const, data: null }),
    ownerAdmin ? getRazorpayXCredentials() : Promise.resolve({ success: true as const, data: null }),
    // Secret-free existence check for every payroll manager (credentials stay owner/admin).
    adminUser && userCtx ? hasRazorpayXConnected(userCtx.orgId) : Promise.resolve(false),
  ]);
  const razorpayxConnected = rxConnected;

  const employees = empResult.success ? empResult.data : [];
  const salaryStructures = salaryResult.success ? salaryResult.data : [];
  const payrollRuns = runsResult.success ? runsResult.data : [];
  // history is ordered by effective_from DESC; [0] is the most recently effective config
  const activeConfigCreatedAt =
    configResult.success && configResult.data && configResult.data.history.length > 0
      ? configResult.data.history[0].created_at
      : null;
  const myPayslips = mySlipsResult.success ? mySlipsResult.data : [];
  const myCompensation = myCompResult.success ? myCompResult.data : null;

  // Late-policy flags keyed by run month (payroll managers). Drives the bonus-ineligible badge.
  const lateFlagsByMonth: Record<
    string,
    Array<{ employee_id: string; late_days_count: number; status: "flagged" | "overridden" }>
  > = {};
  if (adminUser) {
    const months = Array.from(new Set((payrollRuns as { month: string }[]).map((r) => r.month)));
    const flagResults = await Promise.all(months.map((m) => getLateFlagsForMonth(m)));
    months.forEach((m, i) => {
      const res = flagResults[i];
      lateFlagsByMonth[m] = res.success ? res.data : [];
    });
  }

  // Get org name
  let orgName = "Your Company";
  if (userCtx) {
    const supabase = createAdminSupabase();
    const { data: org } = await supabase
      .from("organizations")
      .select("name")
      .eq("id", userCtx.orgId)
      .single();
    if (org) orgName = (org as { name: string }).name;
  }

  // Current employee name for payslip display
  let currentEmployeeName = "Employee";
  if (userCtx?.employeeId) {
    const emp = (employees as any[]).find((e) => e.id === userCtx.employeeId);
    if (emp) currentEmployeeName = `${emp.first_name} ${emp.last_name}`;
  }

  // Orgs that have set up the payroll engine (Settings → Payroll) get the
  // engine's salary editor; everyone else keeps the current screens unchanged.
  // Resolved for every role: it also picks which My Compensation is shown.
  let engineEnabled = false;
  if (userCtx) {
    try {
      const cfg = await loadPayrollConfig(createAdminSupabase(), userCtx.orgId, currentPayMonthIST());
      engineEnabled = cfg.source === "saved";
    } catch {
      engineEnabled = false;
    }
  }
  // Engine orgs: My Compensation comes from the engine, like the pay slip.
  const myEngineResult = engineEnabled ? await getMyEngineCompensation() : null;
  const myEngineCompensation = myEngineResult?.success ? myEngineResult.data : null;

  return (
    <PayrollClient
      engineEnabled={engineEnabled}
      canManagePayroll={adminUser}
      canManageAccess={ownerAdmin}
      settingsConfig={configResult.success ? configResult.data : null}
      razorpayxCredentials={credsResult.success ? credsResult.data : null}
      employees={employees as any}
      salaryStructures={salaryStructures}
      payrollRuns={payrollRuns}
      myPayslips={myPayslips}
      myCompensation={myCompensation}
      myEngineCompensation={myEngineCompensation}
      orgName={orgName}
      currentEmployeeName={currentEmployeeName}
      activeConfigCreatedAt={activeConfigCreatedAt}
      razorpayxConnected={razorpayxConnected}
      viewerEmployeeId={userCtx?.employeeId ?? null}
      isPayrollAdminOnly={paOnly}
      lateFlagsByMonth={lateFlagsByMonth}
    />
  );
}
