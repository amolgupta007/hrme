// Plain module, NOT "use server" (gotcha #85): these take an org id from the
// caller and do no permission check, so they must not be browser-callable.
import { createAdminSupabase } from "@/lib/supabase/server";
import { getDirectReportIds } from "@/lib/managers";
import type { ObjectiveSet } from "@/actions/objectives";

export function mapObjectives(data: any[]): ObjectiveSet[] {
  return data.map((o: any) => ({
    id: o.id,
    org_id: o.org_id,
    employee_id: o.employee_id,
    manager_id: o.manager_id,
    cycle_id: o.cycle_id,
    period_type: o.period_type,
    period_label: o.period_label,
    status: o.status,
    items: Array.isArray(o.items) ? o.items : [],
    manager_feedback: o.manager_feedback,
    employee_name: `${o.employees?.first_name ?? ""} ${o.employees?.last_name ?? ""}`.trim(),
    manager_name: o.managers
      ? `${o.managers?.first_name ?? ""} ${o.managers?.last_name ?? ""}`.trim()
      : null,
    submitted_at: o.submitted_at,
    approved_at: o.approved_at,
    created_at: o.created_at,
  }));
}

export const OBJ_SELECT =
  "*, employees!employee_id(first_name, last_name), managers:employees!manager_id(first_name, last_name)";

export async function getApprovedObjectivesForEmployees(
  orgId: string,
  employeeIds: string[],
  periodLabels?: string[]
): Promise<ObjectiveSet[]> {
  if (employeeIds.length === 0) return [];
  if (periodLabels !== undefined && periodLabels.length === 0) return [];
  const supabase = createAdminSupabase();
  let query = supabase
    .from("objectives")
    .select(OBJ_SELECT)
    .in("employee_id", employeeIds)
    .eq("org_id", orgId)
    .eq("status", "approved");
  if (periodLabels !== undefined && periodLabels.length > 0) {
    query = query.in("period_label", periodLabels);
  }
  const { data } = await query;
  return mapObjectives(data ?? []);
}

export async function getPendingObjectivesCount(orgId: string, clerkUserId: string): Promise<number> {
  const supabase = createAdminSupabase();

  const { data: emp } = await supabase
    .from("employees")
    .select("id")
    .eq("clerk_user_id", clerkUserId)
    .eq("org_id", orgId)
    .single();

  if (!emp) return 0;

  const empId = (emp as { id: string }).id;

  // Get direct reports for dual-manager visibility
  const reportIds = await getDirectReportIds(orgId, empId);
  const orClauses = [`manager_id.eq.${empId}`];
  if (reportIds.length > 0) orClauses.push(`employee_id.in.(${reportIds.join(",")})`);

  const { count } = await supabase
    .from("objectives")
    .select("*", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("status", "submitted")
    .or(orClauses.join(","));

  return count ?? 0;
}
