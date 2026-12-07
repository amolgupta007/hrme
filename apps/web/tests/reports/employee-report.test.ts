import { describe, it, expect } from "vitest";
import { buildReportData } from "@/lib/reports/attendance-report";
import {
  averageClock, buildEmployeeReports, buildLeaveBalances, employeeReportCsv, halfDayLabel, toCsvText,
  type EmployeeReportInputs,
} from "@/lib/reports/employee-report";
import { renderEmployeeReportPdf } from "@/lib/reports/employee-report-pdf";

// Mon 2 Nov – Fri 6 Nov 2026; Sat/Sun off; 6 Nov a holiday.
function attendance() {
  const ist = (d: string, hm: string) => new Date(`${d}T${hm}:00+05:30`).toISOString();
  return buildReportData({
    from: "2026-11-02", to: "2026-11-06", todayIst: "2026-11-30", orgName: "Acme",
    generatedAt: "2026-12-07T06:00:00.000Z",
    employees: [
      { id: "e1", name: "Prem Waghere", department_id: null, department: null },
      { id: "e2", name: "Anup Kamble", department_id: null, department: null },
    ],
    records: [
      { employee_id: "e1", date: "2026-11-02", clock_in_at: ist("2026-11-02", "10:20"), clock_out_at: ist("2026-11-02", "19:00"), total_minutes: 520, source: "web", auto_closed: false, out_of_zone_count: 0, is_late: true },
      { employee_id: "e1", date: "2026-11-03", clock_in_at: ist("2026-11-03", "09:40"), clock_out_at: ist("2026-11-03", "18:40"), total_minutes: 540, source: "auto_close", auto_closed: true, out_of_zone_count: 0, is_late: false },
      { employee_id: "e2", date: "2026-11-02", clock_in_at: ist("2026-11-02", "09:50"), clock_out_at: ist("2026-11-02", "19:00"), total_minutes: 550, source: "web", auto_closed: false, out_of_zone_count: 0, is_late: false },
    ],
    events: [],
    holidays: [{ date: "2026-11-06" }],
    leaves: [{ employee_id: "e1", start_date: "2026-11-04", end_date: "2026-11-04" }],
    wfh: [{ employee_id: "e1", date: "2026-11-05" }],
    orgPolicy: { week_type: 5, off_days: [0, 6] },
    deptOverrides: {}, empOverrides: {},
  });
}

function inputs(): EmployeeReportInputs {
  const a = attendance();
  return {
    orgName: "Acme", from: a.from, to: a.to, dates: a.dates, generatedAt: a.generatedAt,
    balanceYear: 2026, wfhAllowance: 2,
    attendance: a.employees,
    profiles: [
      { id: "e1", name: "Prem Waghere", employeeCode: "007", designation: "Designer", department: null, dateOfJoining: "2024-12-01", employmentType: "full_time", workArrangement: "office", status: "active", email: "prem@x.in", phone: null, managers: ["Sakshi Madhikar"] },
      { id: "e2", name: "Anup Kamble", employeeCode: null, designation: null, department: null, dateOfJoining: "2026-06-01", employmentType: "full_time", workArrangement: "office", status: "active", email: null, phone: "9999999999", managers: [] },
      // A profile with no attendance row (filtered out upstream) is dropped.
      { id: "e-gone", name: "Old Hand", employeeCode: null, designation: null, department: null, dateOfJoining: null, employmentType: null, workArrangement: null, status: "terminated", email: null, phone: null, managers: [] },
    ],
    leaves: [
      { employeeId: "e1", startDate: "2026-11-04", endDate: "2026-11-04", days: 1, policyName: "Casual Leave", policyType: "casual", status: "approved", halfDay: null, reason: "Family", appliedOn: "2026-11-01" },
      { employeeId: "e1", startDate: "2026-11-05", endDate: "2026-11-05", days: 1, policyName: "Sick Leave", policyType: "sick", status: "rejected", halfDay: null, reason: null, appliedOn: "2026-11-04" },
    ],
    policies: [
      { id: "cl", name: "Casual Leave", type: "casual", days_per_year: 8 },
      { id: "up", name: "Unpaid Leave", type: "unpaid", days_per_year: 0 },
    ],
    usage: [
      { employee_id: "e1", policy_id: "cl", days: 3 },
      { employee_id: "e1", policy_id: "cl", days: 1 }, // ledger: a late-arrival deduction
      { employee_id: "e2", policy_id: "cl", days: 5 },
    ],
    wfh: [
      { employeeId: "e1", date: "2026-11-05", status: "approved", overQuota: false },
      { employeeId: "e2", date: "2026-11-03", status: "rejected", overQuota: true },
    ],
    lateDays: [
      { employeeId: "e1", date: "2026-11-02", clockIn: "10:20", lateMinutes: 20, excused: false },
      { employeeId: "e1", date: "2026-11-03", clockIn: "10:05", lateMinutes: 5, excused: true },
    ],
    penalties: [
      { employeeId: "e1", month: "2026-11", kind: "deduction", occurrence: 1, lateCount: 5, triggerDate: "2026-11-19", clDays: 1, lopDays: 0, status: "applied" },
      { employeeId: "e1", month: "2026-11", kind: "warning", occurrence: 1, lateCount: 3, triggerDate: "2026-11-12", clDays: 0, lopDays: 0, status: "applied" },
    ],
  };
}

describe("helpers", () => {
  it("labels half days", () => {
    expect(halfDayLabel("2026-11-04", "2026-11-04", true, false)).toBe("Half day");
    expect(halfDayLabel("2026-11-04", "2026-11-04", false, false)).toBeNull();
    expect(halfDayLabel("2026-11-04", "2026-11-06", true, false)).toBe("First day half");
    expect(halfDayLabel("2026-11-04", "2026-11-06", false, true)).toBe("Last day half");
    expect(halfDayLabel("2026-11-04", "2026-11-06", true, true)).toBe("First and last day half");
  });

  it("averages clock-in times", () => {
    expect(averageClock([])).toBeNull();
    expect(averageClock(["09:40", "10:20"])).toBe("10:00");
    expect(averageClock(["09:59", "10:00"])).toBe("10:00");
  });

  it("derives balances from requests + ledger; unpaid has no balance", () => {
    const rows = buildLeaveBalances(inputs().policies, inputs().usage, "e1");
    expect(rows).toEqual([
      { policyName: "Casual Leave", policyType: "casual", entitled: 8, used: 4, remaining: 4, noBalance: false },
      { policyName: "Unpaid Leave", policyType: "unpaid", entitled: 0, used: 0, remaining: 0, noBalance: true },
    ]);
    // Never another employee's usage, never negative.
    const anup = buildLeaveBalances(inputs().policies, [{ employee_id: "e2", policy_id: "cl", days: 12 }], "e2");
    expect(anup[0].remaining).toBe(0);
  });
});

describe("buildEmployeeReports", () => {
  it("builds one report per employee with attendance, leave, WFH and lateness", () => {
    const bundle = buildEmployeeReports(inputs());
    expect(bundle.reports.map((r) => r.profile.name)).toEqual(["Anup Kamble", "Prem Waghere"]);

    const prem = bundle.reports.find((r) => r.profile.id === "e1")!;
    expect(prem.attendance.daysPresent).toBe(2);
    expect(prem.attendance.summary.leaves).toBe(1);
    expect(prem.attendance.summary.holidays).toBe(1);
    expect(prem.averageClockIn).toBe("10:00");
    expect(prem.autoClockOutDays).toBe(1);
    expect(prem.leaves).toHaveLength(2);
    expect(prem.leaveTypeByDate).toEqual({ "2026-11-04": "Casual Leave" }); // rejected leave isn't a leave day
    expect(prem.wfh).toHaveLength(1);
    expect(prem.lateCount).toBe(1); // the excused day doesn't count
    expect(prem.lateMinutesTotal).toBe(20);
    expect(prem.penalties.map((p) => p.kind)).toEqual(["deduction", "warning"]);
    expect(prem.balances[0].remaining).toBe(4);

    const anup = bundle.reports.find((r) => r.profile.id === "e2")!;
    expect(anup.leaves).toEqual([]);
    expect(anup.lateDays).toEqual([]);
    expect(anup.wfh[0].overQuota).toBe(true);
  });

  it("drops profiles without attendance (terminated / other org)", () => {
    const bundle = buildEmployeeReports(inputs());
    expect(bundle.reports.find((r) => r.profile.id === "e-gone")).toBeUndefined();
  });
});

describe("CSV", () => {
  it("has every section, keyed by employee, with no salary columns", () => {
    const rows = employeeReportCsv(buildEmployeeReports(inputs()));
    const titles = rows.filter((r) => r.length === 1 && r[0]).map((r) => r[0]);
    expect(titles.map((t) => t.split(" ")[0])).toEqual(["EMPLOYEE", "LEAVE", "LEAVE", "WORK", "LATE", "LATE-ARRIVAL", "DAILY"]);
    const flat = rows.flat().join("|").toLowerCase();
    expect(flat).not.toMatch(/salary|ctc|net_pay|gross|pan|aadhaar/);

    // Daily rows are the only 10-column rows.
    const daily = rows.filter((r) => r.length === 10 && r[0] === "Prem Waghere");
    const leaveDay = daily.find((r) => r[1] === "2026-11-04")!;
    expect(leaveDay[2]).toBe("Leave");
    expect(leaveDay[7]).toBe("Casual Leave");
  });

  it("quotes commas and neutralises formula-leading cells", () => {
    const text = toCsvText([["a,b", "=SUM(A1)", 'say "hi"', "+91 99", "plain"]]);
    expect(text).toBe(`"a,b",'=SUM(A1),"say ""hi""",'+91 99,plain`);
  });
});

describe("PDF", () => {
  it("renders a real PDF for one or many employees", async () => {
    const bundle = buildEmployeeReports(inputs());
    const pdf = await renderEmployeeReportPdf(bundle);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(2000);

    const empty = await renderEmployeeReportPdf({ ...bundle, reports: [] });
    expect(empty.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30_000);
});
