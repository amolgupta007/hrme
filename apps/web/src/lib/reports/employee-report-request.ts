// Shared request handling for the employee-report download routes (PDF + CSV):
// auth (owner/admin only), params, org name and file naming. Plain module.
import { getCurrentUser, isAdmin } from "@/lib/current-user";
import { createAdminSupabase } from "@/lib/supabase/server";
import { validateRange } from "./fetch-report-data";
import { fetchEmployeeReport } from "./fetch-employee-report";
import type { EmployeeProfile, EmployeeReportBundle } from "./employee-report";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Make text safe as part of a file name on Windows, macOS and inside a ZIP. */
export function safeFilePart(s: string): string {
  return (
    s
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\.+/, "")
      .slice(0, 80)
      .trim() || "Employee"
  );
}

/** "Riya Desai - 021 - 2026-11-01 to 2026-11-30.pdf" (the ID part is left out when there's none). */
export function employeeReportFileName(
  profile: Pick<EmployeeProfile, "name" | "employeeCode">,
  from: string,
  to: string,
  ext: string,
): string {
  const parts = [safeFilePart(profile.name)];
  const code = profile.employeeCode?.trim();
  if (code) parts.push(safeFilePart(code));
  parts.push(`${from} to ${to}`);
  return `${parts.join(" - ")}.${ext}`;
}

/** Two people with the same name and no ID would overwrite each other in a ZIP — number the repeats. */
export function uniqueFileNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const key = name.toLowerCase();
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    if (n === 1) return name;
    const dot = name.lastIndexOf(".");
    return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`;
  });
}

/** attachment header with an ASCII fallback plus the exact UTF-8 name (RFC 6266 / 5987). */
export function attachmentHeader(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export type EmployeeReportRequest =
  | { ok: true; bundle: EmployeeReportBundle; allEmployees: boolean; orgName: string }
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

  return { ok: true, bundle, allEmployees: !employeeId, orgName };
}
