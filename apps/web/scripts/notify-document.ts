// Announce one company-wide document that needs acknowledgement: email every
// active employee a link to it + an in-app notification. Same code path as an
// upload with "Email & notify employees now" ticked (notifyDocumentPublished),
// for documents uploaded before that existed.
//
//   npx tsx --env-file=.env.local scripts/notify-document.ts <documentId>          # preview only
//   npx tsx --env-file=.env.local scripts/notify-document.ts <documentId> --send   # actually send
//
// Needs NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (+ RESEND_API_KEY to email).
// Sends at most once per document: documents.notified_at is claimed first, so a
// second run (or the "Notify employees" button) is a no-op.
import { createClient } from "@supabase/supabase-js";
import React from "react";

async function main() {
  // Classic JSX runtime under tsx (see send-sign-in-options.tsx).
  (globalThis as { React?: typeof React }).React = React;
  const { notifyDocumentPublished, activeRecipients, documentUrl } = await import("../src/lib/documents/notify");

  const [documentId, flag] = process.argv.slice(2);
  if (!documentId) throw new Error("usage: notify-document.ts <documentId> [--send]");
  const send = flag === "--send";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
  if (send && !process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY missing — nobody would be emailed");
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  const { data: doc, error } = await supabase
    .from("documents")
    .select("id, org_id, name, space, requires_acknowledgment, ack_method, notified_at")
    .eq("id", documentId)
    .maybeSingle();
  if (error) throw error;
  if (!doc) throw new Error(`Document ${documentId} not found`);

  const { data: employees, error: empError } = await supabase
    .from("employees")
    .select("id, first_name, email, status")
    .eq("org_id", doc.org_id);
  if (empError) throw empError;
  const recipients = activeRecipients(employees ?? []);

  console.log(`Document:   ${doc.name} (${doc.space}, ack: ${doc.requires_acknowledgment ? doc.ack_method : "none"})`);
  console.log(`Link:       ${documentUrl(doc.id)}`);
  console.log(`Notified:   ${doc.notified_at ?? "never"}`);
  console.log(`Recipients: ${recipients.length} (${recipients.filter((r) => r.email?.trim()).length} with email)`);

  if (!send) {
    console.log("\nPreview only. Re-run with --send to notify.");
    return;
  }

  const result = await notifyDocumentPublished(supabase, { orgId: doc.org_id, documentId: doc.id });
  console.log("\nResult:", result);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
