// Plain module (NOT "use server" — gotcha #85): a secret-free "is RazorpayX
// connected for this org?" check. Reads only the row id, never keys.
import { createAdminSupabase } from "@/lib/supabase/server";

/**
 * True when the org has RazorpayX credentials saved. A failed read answers
 * true (fail closed): the caller then hides / refuses manual "Mark Paid" for
 * Payroll Admins instead of letting a run be marked paid with no payout.
 */
export async function hasRazorpayXConnected(orgId: string): Promise<boolean> {
  const { data, error } = await createAdminSupabase()
    .from("razorpayx_credentials")
    .select("id")
    .eq("org_id", orgId)
    .maybeSingle();
  if (error) return true;
  return data != null;
}

export const RAZORPAYX_MARK_PAID_ERROR =
  "Payouts for this company go through RazorpayX — an owner or admin sends them.";
