import { Resend } from "resend";
import { emailDomain, withoutPlaceholderRecipients } from "@/lib/email/placeholder-recipients";

const client = new Resend(process.env.RESEND_API_KEY);

// Every app email goes through `emails.send` or `batch.send` on this client,
// so the made-up-address guard lives here once instead of in ~50 call sites.
// A message left with no real recipient is skipped and reported as a no-op
// success (`{ data: null, error: null }`), so callers don't log it as a failure.
type SendFn = typeof client.emails.send;
type BatchFn = typeof client.batch.send;

const rawSend: SendFn = client.emails.send.bind(client.emails);
const rawBatch: BatchFn = client.batch.send.bind(client.batch);

function logSkipped(dropped: string[]) {
  if (dropped.length === 0) return;
  const domains = [...new Set(dropped.map((a) => emailDomain(a) ?? "?"))].join(", ");
  console.warn(`[email] skipped ${dropped.length} placeholder recipient(s) at ${domains}`);
}

client.emails.send = (async (payload, options) => {
  const { message, dropped } = withoutPlaceholderRecipients(payload);
  logSkipped(dropped);
  if (!message) return { data: null, error: null };
  return rawSend(message, options);
}) as SendFn;

client.batch.send = (async (payload, options) => {
  const dropped: string[] = [];
  const kept = payload.flatMap((m) => {
    const res = withoutPlaceholderRecipients(m);
    dropped.push(...res.dropped);
    return res.message ? [res.message] : [];
  });
  logSkipped(dropped);
  if (kept.length === 0) return { data: null, error: null };
  return rawBatch(kept, options);
}) as BatchFn;

export const resend = client;

export const FROM_EMAIL = "support@jambahr.com";       // transactional (leave, docs, training)
export const NOREPLY_EMAIL = "noreply@jambahr.com";    // system / automated (crons, webhooks)
export const NOREPLY_EMAIL_FROM = NOREPLY_EMAIL;       // alias used by ownership-transfer actions
export const FOUNDER_EMAIL_FROM = "amol@jambahr.com";  // personal-feel emails (welcome, founder alerts)
