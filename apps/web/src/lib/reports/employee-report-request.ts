// Shared request handling for the employee-report download routes (PDF + CSV):
// auth (owner/admin only), params, org name and file naming. Plain module.
import { getCurrentUser, isAdmin } from "@/lib/current-user";
import { createAdminSupabase } from "@/lib/supabase/server";
import { validateRange } from "./fetch-report-data";
import { fetchEmployeeReport } from "./fetch-employee-report";
import type { EmployeeReportBundle } from "./employee-report";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export type EmployeeReportRequest =
  | { ok: true; bundle: EmployeeReportBundle; fileBase: string }
  | { ok: false; response: Response };

export async function loadEmployeeReportForRequest(request: Request): Promise<EmployeeReportRequest> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, response: Response.json({ error: "unauthenticated" }, { status: 401 }) };
  if (!isAdmin(user.role)) return { ok: false, response: Response.json({ error: "forbidden" }, { status: 403 }) };

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const rawEmployee = url.searchParams.get("employeeId") ?? "all";
  const employeeId = rawEmployee === "all" ? null : rawEmployee;
  if (validateRange(from, to)) {
    return { ok: false, response: Response.json({ error: "invalid_range" }, { status: 400 }) };
  }
  if (employeeId && !UUID_RE.test(employeeId)) {
    return { ok: false, response: Response.json({ error: "invalid_employee" }, { status: 400 }) };
  }

  const sb = createAdminSupabase();
  const { data: org } = await sb.from("organizations").select("name").eq("id", user.orgId).single();
  const orgName = ((org?.name as string | undefined) ?? "Organization").trim() || "Organization";

  const bundle = await fetchEmployeeReport(user.orgId, orgName, { from, to, employeeId });
  if (employeeId && bundle.reports.length === 0) {
    // Not in this org (or terminated) — never reveal which.
    return { ok: false, response: Response.json({ error: "not_found" }, { status: 404 }) };
  }

  const who = employeeId ? slugify(bundle.reports[0].profile.name) || "employee" : `${slugify(orgName) || "org"}-all`;
  return { ok: true, bundle, fileBase: `employee-report-${who}-${from}-${to}` };
}
