import {
  attachmentHeader, employeeReportFileName, loadEmployeeReportForRequest, safeFilePart,
} from "@/lib/reports/employee-report-request";
import { employeeReportCsv, toCsvText } from "@/lib/reports/employee-report";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET /api/reports/employee/csv?employeeId=<uuid|all>&from=YYYY-MM-DD&to=YYYY-MM-DD
// Owner/admin only. Sectioned CSV (summary, balances, leave, WFH, late, daily);
// for "all" every section lists everyone, keyed by name, in one file.
export async function GET(request: Request): Promise<Response> {
  try {
    const req = await loadEmployeeReportForRequest(request);
    if (!req.ok) return req.response;
    const { bundle } = req;
    const filename = req.allEmployees
      ? `Employee reports - ${safeFilePart(req.orgName)} - ${bundle.from} to ${bundle.to}.csv`
      : employeeReportFileName(bundle.reports[0].profile, bundle.from, bundle.to, "csv");
    // UTF-8 BOM so Excel opens non-ASCII names (and the en dash) correctly.
    const body = "﻿" + toCsvText(employeeReportCsv(bundle));
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": attachmentHeader(filename),
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[reports/employee/csv] failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "render_failed" }, { status: 500 });
  }
}
