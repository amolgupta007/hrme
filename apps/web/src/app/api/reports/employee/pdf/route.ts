import { loadEmployeeReportForRequest } from "@/lib/reports/employee-report-request";
import { renderEmployeeReportPdf } from "@/lib/reports/employee-report-pdf";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET /api/reports/employee/pdf?employeeId=<uuid|all>&from=YYYY-MM-DD&to=YYYY-MM-DD
// Owner/admin only. One employee, or everyone (each person starts a new page).
export async function GET(request: Request): Promise<Response> {
  try {
    const req = await loadEmployeeReportForRequest(request);
    if (!req.ok) return req.response;
    const pdf = await renderEmployeeReportPdf(req.bundle);
    return new Response(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${req.fileBase}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[reports/employee/pdf] failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "render_failed" }, { status: 500 });
  }
}
