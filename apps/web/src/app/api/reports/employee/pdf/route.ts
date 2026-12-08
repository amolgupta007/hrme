import {
  attachmentHeader, employeeReportFileName, loadEmployeeReportForRequest, safeFilePart, uniqueFileNames,
} from "@/lib/reports/employee-report-request";
import { renderEmployeeReportPdf } from "@/lib/reports/employee-report-pdf";
import { createZip } from "@/lib/reports/zip";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET /api/reports/employee/pdf?employeeId=<uuid|all>&from=YYYY-MM-DD&to=YYYY-MM-DD
// Owner/admin only. One employee → one PDF. "all" → a ZIP with one PDF per
// person, each named "<Name> - <ID> - <from> to <to>.pdf".
export async function GET(request: Request): Promise<Response> {
  try {
    const req = await loadEmployeeReportForRequest(request);
    if (!req.ok) return req.response;
    const { bundle } = req;

    if (!req.allEmployees) {
      const report = bundle.reports[0];
      const pdf = await renderEmployeeReportPdf(bundle);
      return new Response(new Uint8Array(pdf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": attachmentHeader(employeeReportFileName(report.profile, bundle.from, bundle.to, "pdf")),
          "Cache-Control": "no-store",
        },
      });
    }

    if (bundle.reports.length === 0) {
      return Response.json({ error: "no_employees" }, { status: 404 });
    }

    // One PDF per person, rendered one at a time to keep memory flat.
    const names = uniqueFileNames(
      bundle.reports.map((r) => employeeReportFileName(r.profile, bundle.from, bundle.to, "pdf")),
    );
    const entries: { name: string; data: Uint8Array }[] = [];
    for (let i = 0; i < bundle.reports.length; i++) {
      const pdf = await renderEmployeeReportPdf({ ...bundle, reports: [bundle.reports[i]] });
      entries.push({ name: names[i], data: new Uint8Array(pdf) });
    }
    const zip = createZip(entries);
    const zipName = `Employee reports - ${safeFilePart(req.orgName)} - ${bundle.from} to ${bundle.to}.zip`;
    return new Response(new Uint8Array(zip), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": attachmentHeader(zipName),
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[reports/employee/pdf] failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "render_failed" }, { status: 500 });
  }
}
