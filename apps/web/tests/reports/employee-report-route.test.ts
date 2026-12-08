import { describe, it, expect, vi, beforeEach } from "vitest";

const getCurrentUser = vi.fn();
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: (...a: unknown[]) => getCurrentUser(...a),
  isAdmin: (role: string) => role === "owner" || role === "admin",
}));
const fetchReport = vi.fn();
vi.mock("@/lib/reports/fetch-employee-report", () => ({
  fetchEmployeeReport: (...a: unknown[]) => fetchReport(...a),
}));
const renderPdf = vi.fn();
vi.mock("@/lib/reports/employee-report-pdf", () => ({
  renderEmployeeReportPdf: (...a: unknown[]) => renderPdf(...a),
}));
vi.mock("@/lib/supabase/server", () => ({
  createAdminSupabase: () => ({
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { name: "Medialoop " } }) }) }) }),
  }),
}));

import { GET as getPdf } from "@/app/api/reports/employee/pdf/route";
import { readZip } from "./zip-reader";
import { GET as getCsv } from "@/app/api/reports/employee/csv/route";

const EMP = "11111111-2222-4333-8444-555555555555";
const req = (path: string, qs: string) => new Request(`http://localhost/api/reports/employee/${path}?${qs}`);

function bundle(names: string[], codes: (string | null)[] = []) {
  return {
    orgName: "Medialoop", from: "2026-11-01", to: "2026-11-30", dates: [], generatedAt: "", balanceYear: 2026,
    wfhAllowance: 2,
    reports: names.map((name, i) => ({
      profile: { id: `e${i}`, name, employeeCode: codes[i] ?? null, designation: null, department: null, dateOfJoining: null, employmentType: null, workArrangement: null, status: "active", email: null, phone: null, managers: [] },
      attendance: { id: `e${i}`, name, department: null, days: [], totalMinutes: 0, daysPresent: 0, summary: { fullDays: 0, halfDays: 0, absents: 0, weekOffs: 0, leaves: 0, holidays: 0, notClockedIn: 0, wfhDays: 0 } },
      averageClockIn: null, autoClockOutDays: 0, leaves: [], leaveTypeByDate: {}, balances: [], wfh: [],
      lateDays: [], lateCount: 0, lateMinutesTotal: 0, penalties: [],
    })),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  renderPdf.mockResolvedValue(Buffer.from("%PDF-fake"));
  fetchReport.mockResolvedValue(bundle(["Prem Waghere"]));
});

describe("employee report routes", () => {
  it("401 when signed out, 403 for non-admins (managers included)", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect((await getPdf(req("pdf", `employeeId=${EMP}&from=2026-11-01&to=2026-11-30`))).status).toBe(401);
    for (const role of ["employee", "manager"]) {
      getCurrentUser.mockResolvedValue({ role, orgId: "o1" });
      expect((await getPdf(req("pdf", `employeeId=${EMP}&from=2026-11-01&to=2026-11-30`))).status).toBe(403);
      expect((await getCsv(req("csv", `employeeId=${EMP}&from=2026-11-01&to=2026-11-30`))).status).toBe(403);
    }
    expect(fetchReport).not.toHaveBeenCalled();
  });

  it("400 on a bad range or a malformed employee id", async () => {
    getCurrentUser.mockResolvedValue({ role: "admin", orgId: "o1" });
    expect((await getPdf(req("pdf", `employeeId=${EMP}&from=2026-01-01&to=2026-06-30`))).status).toBe(400);
    expect((await getPdf(req("pdf", `employeeId=not-a-uuid&from=2026-11-01&to=2026-11-30`))).status).toBe(400);
    expect(fetchReport).not.toHaveBeenCalled();
  });

  it("scopes to the caller's org and returns 404 for an employee outside it", async () => {
    getCurrentUser.mockResolvedValue({ role: "owner", orgId: "org-A" });
    fetchReport.mockResolvedValue(bundle([]));
    const res = await getPdf(req("pdf", `employeeId=${EMP}&from=2026-11-01&to=2026-11-30`));
    expect(res.status).toBe(404);
    expect(fetchReport).toHaveBeenCalledWith("org-A", "Medialoop", { from: "2026-11-01", to: "2026-11-30", employeeId: EMP });
  });

  it("downloads one employee's PDF named after them", async () => {
    getCurrentUser.mockResolvedValue({ role: "admin", orgId: "o1" });
    const res = await getPdf(req("pdf", `employeeId=${EMP}&from=2026-11-01&to=2026-11-30`));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="Prem Waghere - 2026-11-01 to 2026-11-30.pdf"; filename*=UTF-8''${encodeURIComponent("Prem Waghere - 2026-11-01 to 2026-11-30.pdf")}`,
    );
    expect(renderPdf).toHaveBeenCalledTimes(1);
  });

  it("'all' PDF is a ZIP with one PDF per employee, named name - ID - period", async () => {
    getCurrentUser.mockResolvedValue({ role: "admin", orgId: "o1" });
    fetchReport.mockResolvedValue(bundle(["Riya Desai", "Arjun Mehta", "Arjun Mehta"], ["021", null, null]));
    renderPdf.mockImplementation(async (b: any) => Buffer.from(`%PDF-${b.reports.map((r: any) => r.profile.id).join(",")}`));

    const res = await getPdf(req("pdf", "employeeId=all&from=2026-11-01&to=2026-11-30"));
    expect(res.status).toBe(200);
    expect(fetchReport.mock.calls[0][2].employeeId).toBeNull();
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("content-disposition")).toContain('filename="Employee reports - Medialoop - 2026-11-01 to 2026-11-30.zip"');

    const files = readZip(new Uint8Array(await res.arrayBuffer()));
    expect(files.map((f) => f.name)).toEqual([
      "Riya Desai - 021 - 2026-11-01 to 2026-11-30.pdf",
      "Arjun Mehta - 2026-11-01 to 2026-11-30.pdf",
      "Arjun Mehta - 2026-11-01 to 2026-11-30 (2).pdf",
    ]);
    // Each file is that one person's own PDF.
    expect(files.map((f) => Buffer.from(f.data).toString())).toEqual(["%PDF-e0", "%PDF-e1", "%PDF-e2"]);
    expect(renderPdf).toHaveBeenCalledTimes(3);
  });

  it("'all' with nobody in the org is a 404, not an empty ZIP", async () => {
    getCurrentUser.mockResolvedValue({ role: "admin", orgId: "o1" });
    fetchReport.mockResolvedValue(bundle([]));
    const res = await getPdf(req("pdf", "employeeId=all&from=2026-11-01&to=2026-11-30"));
    expect(res.status).toBe(404);
  });

  it("'all' CSV is one file for everyone, named after the org", async () => {
    getCurrentUser.mockResolvedValue({ role: "admin", orgId: "o1" });
    fetchReport.mockResolvedValue(bundle(["A", "B"]));
    const res = await getCsv(req("csv", "employeeId=all&from=2026-11-01&to=2026-11-30"));
    expect(res.status).toBe(200);
    expect(fetchReport.mock.calls[0][2].employeeId).toBeNull();
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toContain('filename="Employee reports - Medialoop - 2026-11-01 to 2026-11-30.csv"');
    const bytes = new Uint8Array(await res.clone().arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // UTF-8 BOM for Excel
    const text = await res.text();
    expect(text).toContain("DAILY ATTENDANCE");
  });

  it("500 when the report can't be built", async () => {
    getCurrentUser.mockResolvedValue({ role: "admin", orgId: "o1" });
    fetchReport.mockRejectedValue(new Error("db down"));
    const res = await getPdf(req("pdf", "employeeId=all&from=2026-11-01&to=2026-11-30"));
    expect(res.status).toBe(500);
  });
});
