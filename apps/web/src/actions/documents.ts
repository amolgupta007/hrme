"use server";

import { checkOrgRefs } from "@/lib/auth/org-refs";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createAdminSupabase } from "@/lib/supabase/server";
import { getCurrentUser, isAdmin } from "@/lib/current-user";
import { ingestDocument, deleteDocumentChunks } from "@/lib/assistant/ingest-document";
import { waitUntil } from "@vercel/functions";
import { notifyDocumentPublished, shouldNotifyOnUpload } from "@/lib/documents/notify";
import type { ActionResult } from "@/types";

// ---- Context helper ----

async function getOrgContext(): Promise<{ orgId: string; clerkUserId: string } | null> {
  const { userId } = auth();
  const user = await getCurrentUser();
  if (!userId || !user) return null;
  return { orgId: user.orgId!, clerkUserId: userId };
}

// ---- Types ----

export type DocumentWithUrl = {
  id: string;
  name: string;
  category: "policy" | "contract" | "id_proof" | "tax" | "certificate" | "other";
  space: "owner_vault" | "company_wide" | "personal";
  ack_method: "type_name" | "audit_trail" | "none";
  file_url: string;
  signed_url: string;
  file_size: number;
  mime_type: string;
  is_company_wide: boolean;
  requires_acknowledgment: boolean;
  acknowledged_by_me: boolean;
  acknowledgment_count: number;
  employee_id: string | null;
  employee_name: string | null;
  uploaded_by: string;
  created_at: string;
  /** When employees were emailed about it (ack request). Null = never announced. */
  notified_at: string | null;
};

export type AckEntry = {
  employeeId: string;
  employeeName: string;
  acknowledgedAt: string;
  signatureText: string | null;
};

export type SignedRecord = {
  documentId: string;
  documentName: string;
  ackMethod: "type_name" | "audit_trail";
  totalEmployees: number;
  acknowledgments: AckEntry[];
  pendingNames: string[];
};

// ---- Actions ----

export async function listDocuments(): Promise<ActionResult<DocumentWithUrl[]>> {
  const ctx = await getOrgContext();
  if (!ctx) return { success: false, error: "Not authenticated" };

  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const supabase = createAdminSupabase();

  const { data: me } = await supabase
    .from("employees")
    .select("id")
    .eq("org_id", ctx.orgId)
    .eq("clerk_user_id", ctx.clerkUserId)
    .single();
  const myEmployeeId = (me as { id: string } | null)?.id ?? null;

  let query = supabase
    .from("documents")
    .select("*, employees!employee_id(first_name, last_name)")
    .eq("org_id", ctx.orgId)
    .order("created_at", { ascending: false });

  if (!isAdmin(user.role)) {
    if (myEmployeeId) {
      query = query.or(
        `space.eq.company_wide,and(space.eq.personal,employee_id.eq.${myEmployeeId})`
      );
    } else {
      query = query.eq("space", "company_wide");
    }
  }

  const [{ data: docs, error }, { data: myAcks }, { data: allAcks }] = await Promise.all([
    query,
    myEmployeeId
      ? supabase
          .from("document_acknowledgments")
          .select("document_id")
          .eq("org_id", ctx.orgId)
          .eq("employee_id", myEmployeeId)
      : Promise.resolve({ data: [] }),
    supabase
      .from("document_acknowledgments")
      .select("document_id")
      .eq("org_id", ctx.orgId),
  ]);

  if (error) return { success: false, error: error.message };

  const ackedByMe = new Set((myAcks ?? []).map((a: any) => a.document_id));
  const ackCountByDoc: Record<string, number> = {};
  for (const a of allAcks ?? []) {
    ackCountByDoc[a.document_id] = (ackCountByDoc[a.document_id] ?? 0) + 1;
  }

  const withUrls = await Promise.all(
    (docs ?? []).map(async (doc: any) => {
      const { data: signed } = await supabase.storage
        .from("documents")
        .createSignedUrl(doc.file_url, 3600);

      return {
        id: doc.id,
        name: doc.name,
        category: doc.category,
        space: doc.space ?? "company_wide",
        ack_method: doc.ack_method ?? "none",
        file_url: doc.file_url,
        signed_url: signed?.signedUrl ?? "",
        file_size: doc.file_size,
        mime_type: doc.mime_type,
        is_company_wide: doc.is_company_wide,
        requires_acknowledgment: doc.requires_acknowledgment,
        acknowledged_by_me: ackedByMe.has(doc.id),
        acknowledgment_count: ackCountByDoc[doc.id] ?? 0,
        employee_id: doc.employee_id,
        employee_name: doc.employees
          ? `${doc.employees.first_name} ${doc.employees.last_name}`
          : null,
        uploaded_by: doc.uploaded_by,
        notified_at: doc.notified_at ?? null,
        created_at: doc.created_at,
      } satisfies DocumentWithUrl;
    })
  );

  return { success: true, data: withUrls };
}

export async function acknowledgeDocument(
  documentId: string,
  method: "type_name" | "audit_trail",
  signatureText?: string
): Promise<ActionResult<void>> {
  const ctx = await getOrgContext();
  if (!ctx) return { success: false, error: "Not authenticated" };

  const { headers } = await import("next/headers");
  const headersList = headers();
  const ip =
    headersList.get("x-forwarded-for") ??
    headersList.get("x-real-ip") ??
    "unknown";
  const userAgent = headersList.get("user-agent") ?? "unknown";

  const supabase = createAdminSupabase();

  const { data: employee } = await supabase
    .from("employees")
    .select("id")
    .eq("org_id", ctx.orgId)
    .eq("clerk_user_id", ctx.clerkUserId)
    .single();

  if (!employee) return { success: false, error: "Employee record not found" };

  const employeeId = (employee as { id: string }).id;

  // Verify the caller is actually allowed to see this document before recording
  // an acknowledgment. Admins can ack anything in their org; everyone else can
  // ack a company-wide doc or their own personal doc only (mirrors listDocuments).
  const { data: doc } = await supabase
    .from("documents")
    .select("space, employee_id")
    .eq("id", documentId)
    .eq("org_id", ctx.orgId)
    .single();

  if (!doc) return { success: false, error: "Document not found" };

  const targetDoc = doc as { space: string | null; employee_id: string | null };
  const user = await getCurrentUser();
  const canSeeDoc =
    (user != null && isAdmin(user.role)) ||
    targetDoc.space === "company_wide" ||
    (targetDoc.space === "personal" && targetDoc.employee_id === employeeId);

  if (!canSeeDoc) {
    return { success: false, error: "You don't have access to this document" };
  }

  const { error } = await supabase
    .from("document_acknowledgments")
    .upsert(
      {
        org_id: ctx.orgId,
        document_id: documentId,
        employee_id: employeeId,
        acknowledged_at: new Date().toISOString(),
        method,
        signature_text: signatureText ?? null,
        ip_address: ip,
        user_agent: userAgent,
      },
      { onConflict: "document_id,employee_id" }
    );

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/documents");
  return { success: true, data: undefined };
}

export async function uploadDocument(formData: FormData): Promise<ActionResult<void>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };
  if (!isAdmin(user.role)) return { success: false, error: "Only admins can upload documents" };
  const ctx = await getOrgContext();
  if (!ctx) return { success: false, error: "Not authenticated" };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { success: false, error: "No file provided" };

  const name = (formData.get("name") as string)?.trim() || file.name;
  const category = (formData.get("category") as string) || "other";
  const space = ((formData.get("space") as string) || "company_wide") as
    | "owner_vault"
    | "company_wide"
    | "personal";
  const ackMethod = ((formData.get("ack_method") as string) || "none") as
    | "type_name"
    | "audit_trail"
    | "none";
  const employeeId = space === "personal"
    ? (formData.get("employee_id") as string) || null
    : null;
  const requiresAck = ackMethod !== "none";
  const isCompanyWide = space === "company_wide";
  // "Email & notify employees now" in the upload dialog; on unless explicitly unticked.
  const notifyEmployees = (formData.get("notify_employees") as string | null) !== "false";

  if (file.size > 10 * 1024 * 1024) {
    return { success: false, error: "File too large — maximum 10 MB" };
  }

  const supabase = createAdminSupabase();

  const refError = await checkOrgRefs(supabase, ctx.orgId, [
    { table: "employees", ids: employeeId, label: "Employee" },
  ]);
  if (refError) return { success: false, error: refError };

  // Resolve uploader's employee UUID from their Clerk user ID
  const { data: uploader } = await supabase
    .from("employees")
    .select("id")
    .eq("org_id", ctx.orgId)
    .eq("clerk_user_id", ctx.clerkUserId)
    .single();

  if (!uploader) {
    return {
      success: false,
      error: "Your employee record was not found. Ask an admin to link your account in the Employees page.",
    };
  }

  const uploaderId = (uploader as { id: string }).id;

  // Build storage path: orgId/uuid-filename
  const ext = file.name.split(".").pop() ?? "";
  const uniqueName = `${crypto.randomUUID()}${ext ? `.${ext}` : ""}`;
  const storagePath = `${ctx.orgId}/${uniqueName}`;

  const bytes = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storagePath, bytes, { contentType: file.type });

  if (uploadError) return { success: false, error: uploadError.message };

  const { data: newDoc, error: dbError } = await supabase
    .from("documents")
    .insert({
      org_id: ctx.orgId,
      name,
      category: category as any,
      space,
      ack_method: ackMethod,
      file_url: storagePath,
      file_size: file.size,
      mime_type: file.type || "application/octet-stream",
      uploaded_by: uploaderId,
      is_company_wide: isCompanyWide,
      employee_id: employeeId,
      requires_acknowledgment: requiresAck,
    })
    .select("id, is_company_wide")
    .single();

  if (dbError) {
    // Clean up orphaned file
    await supabase.storage.from("documents").remove([storagePath]);
    return { success: false, error: dbError.message };
  }

  // Index company-wide docs for the AI assistant (non-blocking; never blocks the upload).
  // ingestDocument internally also checks is_company_wide, but we guard here to avoid
  // spawning background work for personal/vault uploads.
  if (newDoc && (newDoc as { id: string; is_company_wide: boolean }).is_company_wide) {
    const newDocId = (newDoc as { id: string; is_company_wide: boolean }).id;
    // waitUntil keeps the function alive until ingest finishes without blocking the
    // response — the upload returns immediately, the embed work completes in the background.
    waitUntil(
      ingestDocument(newDocId).catch((err) =>
        console.error("[documents] ingestDocument failed:", err)
      )
    );
  }

  // Email + in-app notify everyone who must acknowledge it (non-blocking; never fails the upload).
  if (newDoc && shouldNotifyOnUpload({ space, requiresAck, notifyFlag: notifyEmployees })) {
    const newDocId = (newDoc as { id: string }).id;
    waitUntil(
      notifyDocumentPublished(supabase, { orgId: ctx.orgId, documentId: newDocId }).catch((err) =>
        console.error("[documents] notifyDocumentPublished failed:", err)
      )
    );
  }

  revalidatePath("/dashboard/documents");
  return { success: true, data: undefined };
}

/**
 * Admin: email + in-app notify the company about a document that needs
 * acknowledgement, for documents uploaded without notifying (or before this
 * feature existed). Sends at most once per document.
 */
export async function notifyEmployeesAboutDocument(
  documentId: string
): Promise<ActionResult<{ notified: number; emailed: number }>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };
  if (!isAdmin(user.role)) return { success: false, error: "Only admins can notify employees" };
  const ctx = await getOrgContext();
  if (!ctx) return { success: false, error: "Not authenticated" };

  try {
    const result = await notifyDocumentPublished(createAdminSupabase(), { orgId: ctx.orgId, documentId });
    revalidatePath("/dashboard/documents");
    switch (result.status) {
      case "notified":
        return { success: true, data: { notified: result.notified, emailed: result.emailed } };
      case "already_notified":
        return { success: false, error: "Employees have already been notified about this document" };
      case "not_applicable":
        return { success: false, error: "Only company-wide documents that need acknowledgement can be sent" };
      default:
        return { success: false, error: "Document not found" };
    }
  } catch (err) {
    console.error("[documents] notifyEmployeesAboutDocument failed:", err);
    return { success: false, error: "Couldn't notify employees. Please try again." };
  }
}

export async function deleteDocument(id: string): Promise<ActionResult<void>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };
  if (!isAdmin(user.role)) return { success: false, error: "Only admins can delete documents" };
  const ctx = await getOrgContext();
  if (!ctx) return { success: false, error: "Not authenticated" };

  const supabase = createAdminSupabase();

  const { data: doc, error: fetchError } = await supabase
    .from("documents")
    .select("file_url")
    .eq("id", id)
    .eq("org_id", ctx.orgId)
    .single();

  if (fetchError || !doc) return { success: false, error: "Document not found" };

  const typedDoc = doc as { file_url: string };

  // Delete from storage
  await supabase.storage.from("documents").remove([typedDoc.file_url]);

  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .eq("org_id", ctx.orgId);

  if (error) return { success: false, error: error.message };

  // Belt-and-suspenders: remove any indexed chunks for this document.
  // The FK cascade on doc_chunks will also handle this, but explicit deletion
  // ensures the vector index stays clean even if the FK is ever altered.
  await deleteDocumentChunks(id);

  revalidatePath("/dashboard/documents");
  return { success: true, data: undefined };
}

export async function getSignedRecords(): Promise<ActionResult<SignedRecord[]>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };
  if (!isAdmin(user.role)) return { success: false, error: "Unauthorized" };

  const ctx = await getOrgContext();
  if (!ctx) return { success: false, error: "Not authenticated" };

  const supabase = createAdminSupabase();

  const [{ data: docs }, { data: employees }, { data: acks }] = await Promise.all([
    supabase
      .from("documents")
      .select("id, name, ack_method")
      .eq("org_id", ctx.orgId)
      .eq("requires_acknowledgment", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("employees")
      .select("id, first_name, last_name")
      .eq("org_id", ctx.orgId)
      .eq("status", "active"),
    supabase
      .from("document_acknowledgments")
      .select("document_id, employee_id, acknowledged_at, signature_text")
      .eq("org_id", ctx.orgId),
  ]);

  const allEmployees = (employees ?? []) as {
    id: string;
    first_name: string;
    last_name: string;
  }[];
  const totalEmployees = allEmployees.length;

  const records: SignedRecord[] = (docs ?? []).map((doc: any) => {
    const docAcks = (acks ?? []).filter((a: any) => a.document_id === doc.id);
    const ackedIds = new Set(docAcks.map((a: any) => a.employee_id));

    const acknowledgments: AckEntry[] = docAcks.map((a: any) => {
      const emp = allEmployees.find((e) => e.id === a.employee_id);
      return {
        employeeId: a.employee_id,
        employeeName: emp ? `${emp.first_name} ${emp.last_name}` : "Unknown",
        acknowledgedAt: a.acknowledged_at,
        signatureText: a.signature_text ?? null,
      };
    });

    const pendingNames = allEmployees
      .filter((e) => !ackedIds.has(e.id))
      .map((e) => `${e.first_name} ${e.last_name}`);

    return {
      documentId: doc.id,
      documentName: doc.name,
      ackMethod: doc.ack_method as "type_name" | "audit_trail",
      totalEmployees,
      acknowledgments,
      pendingNames,
    };
  });

  return { success: true, data: records };
}
