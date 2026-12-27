"use server";

import { auth } from "@clerk/nextjs/server";
import { createAdminSupabase } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/current-user";
import { getPendingObjectivesCount } from "@/lib/objectives/queries";
import { loadPendingAcksFor } from "@/lib/announcements/pending";

async function getOrgContext() {
  const { userId } = auth();
  const user = await getCurrentUser();
  if (!userId || !user) return null;
  return { orgId: user.orgId!, clerkUserId: userId };
}

export type PendingCounts = {
  leaves: number;
  documents: number;
  objectives: number;
  /** Announcements waiting for the caller's acknowledgement. */
  announcements: number;
  /** Newest document still waiting for the caller's acknowledgement (bell deep link). */
  latestDocumentToAck: { id: string; name: string } | null;
};

export async function getPendingCounts(): Promise<PendingCounts> {
  const ctx = await getOrgContext();
  if (!ctx) return { leaves: 0, documents: 0, objectives: 0, announcements: 0, latestDocumentToAck: null };

  const supabase = createAdminSupabase();

  // Find current employee ID for acknowledgment check
  const { data: me } = await supabase
    .from("employees")
    .select("id")
    .eq("org_id", ctx.orgId)
    .eq("clerk_user_id", ctx.clerkUserId)
    .single();
  const myEmployeeId = (me as { id: string } | null)?.id ?? null;

  const [leavesResult, docsResult, acksResult, objectivesCount, pendingAnnouncementAcks] = await Promise.all([
    supabase
      .from("leave_requests")
      .select("*", { count: "exact", head: true })
      .eq("org_id", ctx.orgId)
      .eq("status", "pending"),
    supabase
      .from("documents")
      .select("id, name")
      .eq("org_id", ctx.orgId)
      .eq("requires_acknowledgment", true)
      .order("created_at", { ascending: false }),
    myEmployeeId
      ? supabase
          .from("document_acknowledgments")
          .select("document_id")
          .eq("org_id", ctx.orgId)
          .eq("employee_id", myEmployeeId)
      : Promise.resolve({ data: [] }),
    getPendingObjectivesCount(ctx.orgId, ctx.clerkUserId),
    myEmployeeId
      ? loadPendingAcksFor(ctx.orgId, myEmployeeId).catch(() => [])
      : Promise.resolve([]),
  ]);

  const ackedIds = new Set(((acksResult as any).data ?? []).map((a: any) => a.document_id));
  const pendingDocs = (docsResult.data ?? []).filter((d: any) => !ackedIds.has(d.id)) as { id: string; name: string }[];

  return {
    leaves: leavesResult.count ?? 0,
    documents: pendingDocs.length,
    objectives: objectivesCount,
    announcements: pendingAnnouncementAcks.length,
    latestDocumentToAck: pendingDocs[0] ? { id: pendingDocs[0].id, name: pendingDocs[0].name } : null,
  };
}
