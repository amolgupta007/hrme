import type { createAdminSupabase } from "@/lib/supabase/server";
import { getSiblingOrgIds } from "@/lib/attendance/company-group";

type Sb = ReturnType<typeof createAdminSupabase>;

/**
 * May this company add sign-in identifiers to this login?
 *
 * One login can belong to several companies. An identifier added by one of them
 * opens all of them, so it is allowed only when every company the login belongs
 * to is this one or in the same company group. Unknown or failed reads mean no.
 */
export async function loginBelongsOnlyTo(sb: Sb, clerkUserId: string, orgId: string): Promise<boolean> {
  const { data, error } = await sb
    .from("employees")
    .select("org_id")
    .eq("clerk_user_id", clerkUserId)
    .neq("status", "terminated");
  if (error) return false;
  const orgIds = [...new Set(((data ?? []) as { org_id: string }[]).map((r) => r.org_id))];
  if (!orgIds.includes(orgId)) return false;
  if (orgIds.length === 1) return true;
  const siblings = await getSiblingOrgIds(sb, orgId);
  return orgIds.every((id) => id === orgId || siblings.includes(id));
}
