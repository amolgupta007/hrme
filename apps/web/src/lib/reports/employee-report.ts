// Pure assembly for the per-employee report (no I/O). The fetch lives in
// fetch-employee-report.ts; the PDF and CSV render from EmployeeReportBundle.
//
// One report per employee for a period: profile, the attendance days/summary
// (reused from the attendance report so both reports always agree), leave
// requests, leave balances, work-from-home requests and late arrivals.
// Deliberately NO salary, PAN or Aadhaar — admins asked for an HR record, and
// payslips stay in Payroll.
import type { ReportEmployee } from "./attendance-report";

export type EmployeeProfile = {
  id: string;
  name: string;
  employeeCode: string | null;
  designation: string | null;
  department: string | null;
  dateOfJoining: string | null;
  employmentType: string | null;
  workArrangement: string | null;
  status: string | null;
  email: string | null;
  phone: string | null;
  managers: string[];
};

export type LeaveRequestRow = {
  employeeId: string;
  startDate: string;
  endDate: string;
  days: number;
  policyName: string;
  policyType: string;
  status: string;
  /** "First day half" / "Last day half" / "Half day" / null. */
  halfDay: string | null;
  reason: string | null;
  appliedOn: string;
};

export type LeaveBalanceRow = {
  policyName: string;
  policyType: string;
  entitled: number;
  used: number;
  remaining: number;
  /** Unpaid / comp-off policies carry no balance. */
  noBalance: boolean;
};

export type WfhRow = { employeeId: string; date: string; status: string; overQuota: boolean };

export type LateDayRow = {
  employeeId: string;
  date: string;
  clockIn: string | null;
  lateMinutes: number;
  excused: boolean;
};

export type LatePenaltyRow = {
  employeeId: string;
  month: string;
  kind: string;
  occurrence: number;
  lateCount: number;
  triggerDate: string;
  clDays: number;
  lopDays: number;
  status: string;
};

export type EmployeeReport = {
  profile: EmployeeProfile;
  attendance: ReportEmployee;
  /** Average first clock-in (IST HH:MM) over days with a clock-in; null if none. */
  averageClockIn: string | null;
  autoClockOutDays: number;
  leaves: LeaveRequestRow[];
  /** Leave policy name per date, for approved leave on that day. */
  leaveTypeByDate: Record<string, string>;
  balances: LeaveBalanceRow[];
  wfh: WfhRow[];
  lateDays: LateDayRow[];
  /** Late days that count (not excused). */
  lateCount: number;
  lateMinutesTotal: number;
  penalties: LatePenaltyRow[];
};

export type EmployeeReportBundle = {
  orgName: string;
  from: string;
  to: string;
  dates: string[];
  generatedAt: string;
  /** Calendar year the leave balances are for (year of `to`). */
  balanceYear: number;
  /** Org WFH monthly allowance, or null when WFH is off. */
  wfhAllowance: number | null;
  reports: EmployeeReport[];
};

export type EmployeeReportInputs = {
  orgName: string;
  from: string;
  to: string;
  dates: string[];
  generatedAt: string;
  balanceYear: number;
  wfhAllowance: number | null;
  attendance: ReportEmployee[];
  profiles: EmployeeProfile[];
  leaves: LeaveRequestRow[];
  policies: { id: string; name: string; type: string; days_per_year: number }[];
  /** Approved-request + ledger usage for balanceYear (see lib/leaves/balance.ts). */
  usage: { employee_id: string; policy_id: string; days: number }[];
  wfh: WfhRow[];
  lateDays: LateDayRow[];
  penalties: LatePenaltyRow[];
};

const NO_BALANCE_TYPES = new Set(["unpaid", "comp_off"]);

export function halfDayLabel(start: string, end: string, startHalf: boolean, endHalf: boolean): string | null {
  if (start === end) return startHalf || endHalf ? "Half day" : null;
  if (startHalf && endHalf) return "First and last day half";
  if (startHalf) return "First day half";
  if (endHalf) return "Last day half";
  return null;
}

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function averageClock(times: string[]): string | null {
  if (times.length === 0) return null;
  const avg = Math.round(times.reduce((sum, t) => sum + minutesOf(t), 0) / times.length);
  return `${String(Math.floor(avg / 60)).padStart(2, "0")}:${String(avg % 60).padStart(2, "0")}`;
}

function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  const end = new Date(`${to}T00:00:00Z`).getTime();
  for (let t = new Date(`${from}T00:00:00Z`).getTime(); t <= end; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

export function buildLeaveBalances(
  policies: EmployeeReportInputs["policies"],
  usage: EmployeeReportInputs["usage"],
  employeeId: string,
): LeaveBalanceRow[] {
  const used: Record<string, number> = {};
  for (const u of usage) {
    if (u.employee_id !== employeeId) continue;
    used[u.policy_id] = (used[u.policy_id] ?? 0) + Number(u.days);
  }
  return policies.map((p) => {
    const noBalance = NO_BALANCE_TYPES.has(p.type) || Number(p.days_per_year) <= 0;
    const u = Math.round((used[p.id] ?? 0) * 10) / 10;
    const entitled = Number(p.days_per_year);
    return {
      policyName: p.name,
      policyType: p.type,
      entitled,
      used: u,
      remaining: noBalance ? 0 : Math.max(0, Math.round((entitled - u) * 10) / 10),
      noBalance,
    };
  });
}

export function buildEmployeeReports(input: EmployeeReportInputs): EmployeeReportBundle {
  const attendanceById = new Map(input.attendance.map((a) => [a.id, a]));
  const reports: EmployeeReport[] = [];

  // Attendance decides who's in the report (it already applies the org +
  // status + employee filters); profiles fill in the details.
  for (const profile of input.profiles) {
    const attendance = attendanceById.get(profile.id);
    if (!attendance) continue;

    const leaves = input.leaves
      .filter((l) => l.employeeId === profile.id)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));

    const leaveTypeByDate: Record<string, string> = {};
    for (const l of leaves) {
      if (l.status !== "approved") continue;
      for (const d of eachDate(l.startDate, l.endDate)) {
        if (d >= input.from && d <= input.to) leaveTypeByDate[d] = l.policyName;
      }
    }

    const lateDays = input.lateDays
      .filter((l) => l.employeeId === profile.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const counted = lateDays.filter((l) => !l.excused);

    const clockIns = attendance.days
      .filter((d) => d.state === "worked" && d.firstIn)
      .map((d) => d.firstIn as string);

    reports.push({
      profile,
      attendance,
      averageClockIn: averageClock(clockIns),
      autoClockOutDays: attendance.days.filter((d) => d.autoClosed).length,
      leaves,
      leaveTypeByDate,
      balances: buildLeaveBalances(input.policies, input.usage, profile.id),
      wfh: input.wfh.filter((w) => w.employeeId === profile.id).sort((a, b) => a.date.localeCompare(b.date)),
      lateDays,
      lateCount: counted.length,
      lateMinutesTotal: counted.reduce((sum, l) => sum + l.lateMinutes, 0),
      penalties: input.penalties
        .filter((p) => p.employeeId === profile.id)
        .sort((a, b) => a.month.localeCompare(b.month) || a.occurrence - b.occurrence),
    });
  }

  reports.sort((a, b) => a.profile.name.localeCompare(b.profile.name));

  return {
    orgName: input.orgName,
    from: input.from,
    to: input.to,
    dates: input.dates,
    generatedAt: input.generatedAt,
    balanceYear: input.balanceYear,
    wfhAllowance: input.wfhAllowance,
    reports,
  };
}

// ---- Labels shared by the PDF and CSV ----

export const STATUS_LABELS: Record<string, string> = {
  FD: "Full day",
  HD: "Half day",
  P: "Present, not clocked in",
  A: "Absent",
  WO: "Week-off",
  H: "Holiday",
  L: "Leave",
  "–": "",
};

export function titleCase(s: string | null | undefined): string {
  if (!s) return "";
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function penaltyLabel(p: LatePenaltyRow): string {
  if (p.kind === "warning") return "Warning";
  const parts: string[] = [];
  if (p.clDays > 0) parts.push(`${p.clDays} CL`);
  if (p.lopDays > 0) parts.push(`${p.lopDays} LOP`);
  return `Deduction${parts.length ? ` (${parts.join(" + ")})` : ""}`;
}

// ---- CSV ----
//
// Sectioned CSV (blank line between sections) so one file holds everything and
// still opens cleanly in Excel / Google Sheets. Every section carries the
// employee name, so it works for one employee or the whole company.

export function employeeReportCsv(bundle: EmployeeReportBundle): string[][] {
  const rows: string[][] = [];
  const section = (title: string, header: string[]) => {
    if (rows.length) rows.push([]);
    rows.push([title]);
    rows.push(header);
  };

  section(`EMPLOYEE REPORT ${bundle.from} to ${bundle.to} — ${bundle.orgName}`, [
    "employee", "employee_code", "designation", "department", "date_of_joining", "work_arrangement",
    "days_present", "full_days", "half_days", "absent", "leave_days", "holidays", "week_offs",
    "present_not_clocked_in", "wfh_days", "total_hours", "average_clock_in", "auto_clock_out_days",
    "late_days", "late_minutes_total",
  ]);
  for (const r of bundle.reports) {
    const s = r.attendance.summary;
    rows.push([
      r.profile.name, r.profile.employeeCode ?? "", r.profile.designation ?? "", r.profile.department ?? "",
      r.profile.dateOfJoining ?? "", r.profile.workArrangement ?? "",
      String(r.attendance.daysPresent), String(s.fullDays), String(s.halfDays), String(s.absents),
      String(s.leaves), String(s.holidays), String(s.weekOffs), String(s.notClockedIn), String(s.wfhDays),
      (r.attendance.totalMinutes / 60).toFixed(1), r.averageClockIn ?? "", String(r.autoClockOutDays),
      String(r.lateCount), String(r.lateMinutesTotal),
    ]);
  }

  section(`LEAVE BALANCES (calendar year ${bundle.balanceYear})`, [
    "employee", "leave_type", "entitled", "used", "remaining",
  ]);
  for (const r of bundle.reports) {
    for (const b of r.balances) {
      rows.push([
        r.profile.name, b.policyName,
        b.noBalance ? "" : String(b.entitled), String(b.used), b.noBalance ? "no balance" : String(b.remaining),
      ]);
    }
  }

  section("LEAVE REQUESTS", [
    "employee", "from", "to", "days", "leave_type", "half_day", "status", "applied_on", "reason",
  ]);
  for (const r of bundle.reports) {
    for (const l of r.leaves) {
      rows.push([
        r.profile.name, l.startDate, l.endDate, String(l.days), l.policyName, l.halfDay ?? "",
        l.status, l.appliedOn, l.reason ?? "",
      ]);
    }
  }

  section("WORK FROM HOME", ["employee", "date", "status", "over_allowance"]);
  for (const r of bundle.reports) {
    for (const w of r.wfh) rows.push([r.profile.name, w.date, w.status, w.overQuota ? "yes" : ""]);
  }

  section("LATE ARRIVALS", ["employee", "date", "clock_in", "minutes_late", "excused"]);
  for (const r of bundle.reports) {
    for (const l of r.lateDays) {
      rows.push([r.profile.name, l.date, l.clockIn ?? "", String(l.lateMinutes), l.excused ? "yes" : ""]);
    }
  }

  section("LATE-ARRIVAL WARNINGS AND DEDUCTIONS", [
    "employee", "month", "action", "late_count", "date", "cl_days", "lop_days", "status",
  ]);
  for (const r of bundle.reports) {
    for (const p of r.penalties) {
      rows.push([
        r.profile.name, p.month, penaltyLabel(p), String(p.lateCount), p.triggerDate,
        String(p.clDays), String(p.lopDays), p.status,
      ]);
    }
  }

  section("DAILY ATTENDANCE", [
    "employee", "date", "status", "clock_in", "clock_out", "hours", "late", "leave_type", "wfh", "auto_clock_out",
  ]);
  for (const r of bundle.reports) {
    const excused = new Set(r.lateDays.filter((l) => l.excused).map((l) => l.date));
    for (const d of r.attendance.days) {
      rows.push([
        r.profile.name, d.date, STATUS_LABELS[d.statusCode] ?? d.statusCode,
        d.firstIn ?? "", d.lastOut ?? "", d.minutes > 0 ? (d.minutes / 60).toFixed(1) : "",
        d.isLate ? (excused.has(d.date) ? "excused" : "yes") : "", r.leaveTypeByDate[d.date] ?? "", d.wfh ? "yes" : "", d.autoClosed ? "yes" : "",
      ]);
    }
  }

  return rows;
}

/** RFC 4180 quoting; prefixes formula-leading cells so Excel won't evaluate them. */
export function toCsvText(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let v = cell ?? "";
          if (/^[=+\-@]/.test(v)) v = `'${v}`;
          return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(","),
    )
    .join("\r\n");
}
