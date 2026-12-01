// Plain module — NOT "use server" (gotcha #85): it reads employee emails and
// sends mail/push, so it must never be a browser-callable RPC.
//
// When a company-wide document that needs acknowledgement is published, every
// active employee who hasn't acknowledged it yet (the uploader included) gets:
//   • an in-app `notifications` row (type `doc_ack`) + a push, and
//   • an email with a link straight to that document.
//
// A document is announced at most once: `documents.notified_at` is claimed with
// a conditional update before anything is sent (upload, the "Notify employees"
// button and scripts/notify-document.ts all go through here). Everything after
// the claim is best-effort and never throws.

import { createElement } from "react";
import { sendPush } from "@/lib/mobile/push";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { DocumentPublishedEmail } from "@/components/emails/document-published";

const APP_URL = "https://jambahr.com";

/** Statuses that are no longer part of the company (announcements use the same rule). */
const INACTIVE_STATUSES = new Set(["terminated", "inactive"]);

const CATEGORY_LABELS: Record<string, string> = {
  policy: "policy",
  contract: "contract",
  id_proof: "document",
  tax: "document",
  certificate: "certificate",
  other: "document",
};

export function documentUrl(documentId: string): string {
  return `${APP_URL}/dashboard/documents?doc=${encodeURIComponent(documentId)}`;
}

/**
 * Should an upload announce the document straight away? Only company-wide
 * documents that require acknowledgement, and only when the admin left
 * "Email & notify employees now" ticked.
 */
export function shouldNotifyOnUpload(args: {
  space: string;
  requiresAck: boolean;
  notifyFlag: boolean;
}): boolean {
  return args.space === "company_wide" && args.requiresAck && args.notifyFlag;
}

export type DocumentRecipient = {
  id: string;
  first_name: string | null;
  email: string | null;
  status: string | null;
};

/** Everyone still in the company — on_leave included, terminated/inactive not. */
export function activeRecipients<T extends { status: string | null }>(employees: T[]): T[] {
  return employees.filter((e) => !INACTIVE_STATUSES.has((e.status ?? "").toLowerCase()));
}

export type NotifyDocumentResult =
  | { status: "already_notified" }
  | { status: "not_applicable" }
  | { status: "not_found" }
  | { status: "notified"; notified: number; emailed: number };

/**
 * Announce a document to the company. Safe to call more than once — only the
 * first call that claims `notified_at` sends anything.
 */
export async function notifyDocumentPublished(
  supabase: any,
  args: { orgId: string; documentId: string }
): Promise<NotifyDocumentResult> {
  const { orgId, documentId } = args;

  // Check eligibility first, so a document that can't be announced is never claimed.
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id, name, category, ack_method, requires_acknowledgment, is_company_wide, space, notified_at")
    .eq("id", documentId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (docError) throw new Error(`Could not load document: ${docError.message}`);
  if (!doc) return { status: "not_found" };
  if (doc.notified_at) return { status: "already_notified" };
  if (!doc.requires_acknowledgment || doc.space !== "company_wide") return { status: "not_applicable" };

  // One-shot claim: only the caller whose update matches a NULL notified_at proceeds.
  const { data: claimed, error: claimError } = await supabase
    .from("documents")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", documentId)
    .eq("org_id", orgId)
    .is("notified_at", null)
    .select("id");
  if (claimError) throw new Error(`Could not claim document: ${claimError.message}`);
  if (!claimed || claimed.length === 0) return { status: "already_notified" };

  const [{ data: org }, { data: employees, error: empError }, { data: acks, error: ackError }] = await Promise.all([
    supabase.from("organizations").select("name").eq("id", orgId).maybeSingle(),
    supabase.from("employees").select("id, first_name, email, status").eq("org_id", orgId),
    supabase.from("document_acknowledgments").select("employee_id").eq("org_id", orgId).eq("document_id", documentId),
  ]);
  if (empError || ackError) {
    // Nobody was told — release the claim so a retry (button / script) can send it.
    await supabase.from("documents").update({ notified_at: null }).eq("id", documentId).eq("org_id", orgId);
    throw new Error(`Could not load recipients: ${(empError ?? ackError).message}`);
  }

  // Anyone who already acknowledged it (an older document announced late) isn't asked again.
  const acknowledged = new Set(((acks ?? []) as { employee_id: string }[]).map((a) => a.employee_id));
  const recipients = activeRecipients((employees ?? []) as DocumentRecipient[]).filter((e) => !acknowledged.has(e.id));
  const orgName = ((org?.name as string | undefined) ?? "Your company").trim() || "Your company";
  const docName = doc.name as string;
  const categoryLabel = CATEGORY_LABELS[doc.category as string] ?? "document";
  const ackMethod: "type_name" | "audit_trail" = doc.ack_method === "type_name" ? "type_name" : "audit_trail";

  await notifyInApp(supabase, { orgId, documentId, docName, categoryLabel, employeeIds: recipients.map((r) => r.id) });
  const emailed = await emailRecipients({ recipients, orgName, documentId, docName, categoryLabel, ackMethod });

  return { status: "notified", notified: recipients.length, emailed };
}

async function notifyInApp(
  supabase: any,
  args: { orgId: string; documentId: string; docName: string; categoryLabel: string; employeeIds: string[] }
): Promise<void> {
  const { orgId, documentId, docName, categoryLabel, employeeIds } = args;
  if (employeeIds.length === 0) return;
  const title = `New ${categoryLabel} to acknowledge`;
  const body = `Please read and acknowledge “${docName}”.`;
  const data = { documentId };

  try {
    const { error } = await supabase.from("notifications").insert(
      employeeIds.map((employee_id) => ({ org_id: orgId, employee_id, type: "doc_ack", title, body, data }))
    );
    // supabase-js reports a CHECK violation as { error }, not a throw.
    if (error) console.warn("[documents] in-app notification insert failed", error.message);
  } catch (err) {
    console.warn("[documents] in-app notification insert failed", err);
  }
  try {
    await sendPush(supabase, employeeIds, { title, body, data: { ...data, type: "doc_ack" } });
  } catch {
    // sendPush swallows internally; defense in depth.
  }
}

/**
 * Resend batch endpoint, ≤100 per call, so a whole-company send doesn't trip
 * the per-second rate limit. Phone-only staff (no email) only get the in-app
 * row. Returns how many emails Resend accepted.
 */
async function emailRecipients(args: {
  recipients: DocumentRecipient[];
  orgName: string;
  documentId: string;
  docName: string;
  categoryLabel: string;
  ackMethod: "type_name" | "audit_trail";
}): Promise<number> {
  if (!process.env.RESEND_API_KEY) return 0;
  const withEmail = args.recipients.filter((r) => !!r.email?.trim());
  const url = documentUrl(args.documentId);
  let sent = 0;
  for (let i = 0; i < withEmail.length; i += 100) {
    const chunk = withEmail.slice(i, i + 100);
    try {
      const { error } = await resend.batch.send(
        chunk.map((r) => ({
          from: FROM_EMAIL,
          to: r.email!.trim(),
          subject: `Action needed: read and acknowledge “${args.docName}”`,
          react: createElement(DocumentPublishedEmail, {
            employeeName: r.first_name?.trim() || "there",
            orgName: args.orgName,
            documentName: args.docName,
            categoryLabel: args.categoryLabel,
            ackMethod: args.ackMethod,
            documentUrl: url,
          }),
        }))
      );
      if (error) {
        console.warn("[documents] email batch failed", error);
        continue;
      }
      sent += chunk.length;
    } catch (err) {
      console.warn("[documents] email batch failed", err);
    }
  }
  return sent;
}
