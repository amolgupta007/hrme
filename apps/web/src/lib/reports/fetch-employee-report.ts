// Server-only data assembly for the per-employee report. Plain module (NOT
// "use server") so nothing here becomes a browser-callable RPC; the action and
// the PDF route wrap it and do the admin check.
import { createAdminSupabase } from "@/lib/supabase/server";
import { loadLeaveAdjustmentUsage } from "@/lib/leaves/balance";
import { fetchAttendanceReportData, validateRange } from "./fetch-report-data";
import {
  buildEmployeeReports, halfDayLabel,
  type EmployeeProfile, type EmployeeReportBundle, type LatePenaltyRow, type LateDayRow,
  type LeaveRequestRow, type WfhRow,
} from "./employee-report";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const istClock = (iso: string) => new Date(new Date(iso).getTime() + IST_OFFSET_MS).toISOString().slice(11, 16);

function throwIf(error: { message: string } | null | undefined, what: string) {
  if (error) throw new Error(`${what}: ${error.message}`);
}

/**
 * Build the report for one employee (`employeeId`) or everyone not terminated
 * (`employeeId` null). Always scoped to `orgId`; an employee from another org
 * simply yields an empty report.
 */
export async function fetchEmployeeReport(
  orgId: string,
  orgName: string,
  params: { from: string; to: string; employeeId: string | null },
): Promise<EmployeeReportBundle> {
  const invalid = validateRange(params.from, params.to);
  if (invalid) throw new Error(invalid);
  const { from, to, employeeId } = params;
  const sb = createAdminSupabase();

  // Attendance first: it applies the org/status/employee filter and decides who's in.
  const attendance = await fetchAttendanceReportData(orgId, orgName, {
    from, to, employeeIds: employeeId ? [employeeId] : null,
  });
  const empIds = attendance.employees.map((e) => e.id);
  const balanceYear = Number(to.slice(0, 4));
  const fromMonth = from.slice(0, 7);
  const toMonth = to.slice(0, 7);

  if (empIds.length === 0) {
    return buildEmployeeReports({
      orgName, from, to, dates: attendance.dates, generatedAt: attendance.generatedAt,
      balanceYear, wfhAllowance: null, attendance: [], profiles: [], leaves: [], policies: [],
      usage: [], wfh: [], lateDays: [], penalties: [],
    });
  }

  const [empRes, leaveRes, policyRes, approvedRes, wfhRes, lateRes, penaltyRes, orgRes, usageLedger] =
    await Promise.all([
      sb.from("employees")
        .select("id, first_name, last_name, employee_code, designation, date_of_joining, employment_type, work_arrangement, status, email, phone, reporting_manager_id, reporting_manager_2_id, departments!department_id(name)")
        .eq("org_id", orgId)
        .in("id", empIds),
      sb.from("leave_requests")
        .select("employee_id, start_date, end_date, days, status, start_half_day, end_half_day, reason, created_at, leave_policies(name, type)")
        .eq("org_id", orgId)
        .in("employee_id", empIds)
        .lte("start_date", to)
        .gte("end_date", from)
        .order("start_date"),
      sb.from("leave_policies").select("id, name, type, days_per_year").eq("org_id", orgId).order("name"),
      sb.from("leave_requests")
        .select("employee_id, policy_id, days")
        .eq("org_id", orgId)
        .in("employee_id", empIds)
        .eq("status", "approved")
        .gte("start_date", `${balanceYear}-01-01`)
        .lte("end_date", `${balanceYear}-12-31`),
      sb.from("wfh_requests")
        .select("employee_id, date, status, over_quota")
        .eq("org_id", orgId)
        .in("employee_id", empIds)
        .gte("date", from)
        .lte("date", to)
        .order("date"),
      sb.from("attendance_records")
        .select("employee_id, date, clock_in_at, late_minutes, late_excused")
        .eq("org_id", orgId)
        .in("employee_id", empIds)
        .eq("is_late", true)
        .gte("date", from)
        .lte("date", to)
        .order("date"),
      sb.from("late_penalty_events")
        .select("employee_id, month, kind, occurrence_no, late_count, trigger_date, cl_days, lop_days, status")
        .eq("org_id", orgId)
        .in("employee_id", empIds)
        .gte("month", fromMonth)
        .lte("month", toMonth),
      sb.from("organizations").select("settings").eq("id", orgId).maybeSingle(),
      loadLeaveAdjustmentUsage(sb, { orgId, year: balanceYear, employeeIds: empIds }),
    ]);

  // Core data must load; a missing optional module (WFH / late ladder tables)
  // degrades to an empty section rather than failing the whole report.
  throwIf(empRes.error, "employees");
  throwIf(leaveRes.error, "leave requests");
  throwIf(policyRes.error, "leave policies");
  throwIf(approvedRes.error, "leave usage");
  throwIf(lateRes.error, "late arrivals");

  const employees = (empRes.data ?? []) as Array<Record<string, any>>;
  const managerIds = [
    ...new Set(
      employees.flatMap((e) => [e.reporting_manager_id, e.reporting_manager_2_id]).filter(Boolean) as string[],
    ),
  ];
  const managerNames = new Map<string, string>();
  if (managerIds.length) {
    const { data: mgrs } = await sb.from("employees").select("id, first_name, last_name").eq("org_id", orgId).in("id", managerIds);
    for (const m of mgrs ?? []) managerNames.set(m.id as string, `${m.first_name} ${m.last_name ?? ""}`.trim());
  }

  const profiles: EmployeeProfile[] = employees.map((e) => ({
    id: e.id,
    name: `${(e.first_name ?? "").trim()} ${(e.last_name ?? "").trim()}`.trim(),
    employeeCode: e.employee_code ?? null,
    designation: e.designation ?? null,
    department: (e.departments as { name: string } | null)?.name ?? null,
    dateOfJoining: e.date_of_joining ?? null,
    employmentType: e.employment_type ?? null,
    workArrangement: e.work_arrangement ?? null,
    status: e.status ?? null,
    email: e.email ?? null,
    phone: e.phone ?? null,
    managers: [e.reporting_manager_id, e.reporting_manager_2_id]
      .filter(Boolean)
      .map((id: string) => managerNames.get(id))
      .filter((n): n is string => !!n),
  }));

  const leaves: LeaveRequestRow[] = ((leaveRes.data ?? []) as Array<Record<string, any>>).map((l) => {
    const policy = l.leave_policies as { name: string; type: string } | null;
    return {
      employeeId: l.employee_id,
      startDate: l.start_date,
      endDate: l.end_date,
      days: Number(l.days),
      policyName: policy?.name ?? "Leave",
      policyType: policy?.type ?? "",
      status: l.status,
      halfDay: halfDayLabel(l.start_date, l.end_date, !!l.start_half_day, !!l.end_half_day),
      reason: l.reason ?? null,
      appliedOn: String(l.created_at ?? "").slice(0, 10),
    };
  });

  const wfh: WfhRow[] = wfhRes.error
    ? []
    : ((wfhRes.data ?? []) as Array<Record<string, any>>).map((w) => ({
        employeeId: w.employee_id, date: w.date, status: w.status, overQuota: !!w.over_quota,
      }));

  const lateDays: LateDayRow[] = ((lateRes.data ?? []) as Array<Record<string, any>>).map((r) => ({
    employeeId: r.employee_id,
    date: r.date,
    clockIn: r.clock_in_at ? istClock(r.clock_in_at) : null,
    lateMinutes: Number(r.late_minutes ?? 0),
    excused: !!r.late_excused,
  }));

  const penalties: LatePenaltyRow[] = penaltyRes.error
    ? []
    : ((penaltyRes.data ?? []) as Array<Record<string, any>>).map((p) => ({
        employeeId: p.employee_id,
        month: p.month,
        kind: p.kind,
        occurrence: Number(p.occurrence_no),
        lateCount: Number(p.late_count),
        triggerDate: p.trigger_date,
        clDays: Number(p.cl_days ?? 0),
        lopDays: Number(p.lop_days ?? 0),
        status: p.status,
      }));

  const wfhSettings = (orgRes.data?.settings as any)?.attendance?.wfh;
  const wfhAllowance = wfhSettings?.enabled ? Number(wfhSettings.monthly_allowance ?? 0) : null;

  const usage = [
    ...((approvedRes.data ?? []) as Array<{ employee_id: string; policy_id: string; days: number }>).map((r) => ({
      employee_id: r.employee_id, policy_id: r.policy_id, days: Number(r.days),
    })),
    ...usageLedger,
  ];

  return buildEmployeeReports({
    orgName,
    from,
    to,
    dates: attendance.dates,
    generatedAt: attendance.generatedAt,
    balanceYear,
    wfhAllowance,
    attendance: attendance.employees,
    profiles,
    leaves,
    policies: (policyRes.data ?? []) as Array<{ id: string; name: string; type: string; days_per_year: number }>,
    usage,
    wfh,
    lateDays,
    penalties,
  });
}
