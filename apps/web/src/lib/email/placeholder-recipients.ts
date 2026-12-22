/**
 * Made-up email addresses must never reach Resend.
 *
 * The demo data in PlayPause Studios (seeded 2026-06) gives ~34 staff
 * addresses at domains nobody reads: `*@themanproject.com`,
 * `*.demo@playpause.studio`, `*@frameforge.studio`. Every weekly reminder
 * (documents on Monday, training on Wednesday) was sending to them and
 * bouncing, which hurts JambaHR's sender reputation — and with it delivery
 * for real customers like Medialoop.
 *
 * The guard is per address, not per org, on purpose: the demo org also holds
 * real accounts (the owner, test logins) whose mail should keep working.
 * It is applied once, inside `@/lib/resend`, so every sender is covered.
 *
 * Extra domains can be added without a deploy-time code change through the
 * `EMAIL_BLOCKED_DOMAINS` env var (comma-separated).
 */

/** Domains used only by seeded demo staff. Every address at these bounces. */
export const DEMO_EMAIL_DOMAINS: readonly string[] = [
  "themanproject.com",
  "playpause.studio",
  "frameforge.studio",
];

/** RFC 2606 / 6761 names that can never receive mail. */
const RESERVED_DOMAINS = ["example.com", "example.net", "example.org"];
const RESERVED_TLDS = ["example", "test", "invalid", "localhost", "local"];

function extraBlockedDomains(): string[] {
  return (process.env.EMAIL_BLOCKED_DOMAINS ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

/** The domain part of an address, lower-cased. Handles `Name <a@b.com>`. */
export function emailDomain(address: string): string | null {
  const trimmed = address.trim();
  const angle = trimmed.match(/<([^>]+)>\s*$/);
  const bare = (angle ? angle[1] : trimmed).trim();
  const at = bare.lastIndexOf("@");
  if (at < 1 || at === bare.length - 1) return null;
  return bare.slice(at + 1).toLowerCase().replace(/\.$/, "");
}

function matchesDomain(domain: string, blocked: string): boolean {
  return domain === blocked || domain.endsWith(`.${blocked}`);
}

/** True when the address can't (or must not) receive real mail. */
export function isPlaceholderEmail(address: string | null | undefined): boolean {
  if (!address) return false;
  const domain = emailDomain(address);
  if (!domain) return false;
  const tld = domain.slice(domain.lastIndexOf(".") + 1);
  if (RESERVED_TLDS.includes(tld)) return true;
  const blocked = [...RESERVED_DOMAINS, ...DEMO_EMAIL_DOMAINS, ...extraBlockedDomains()];
  return blocked.some((b) => matchesDomain(domain, b));
}

type RecipientField = string | string[] | undefined;

function cleanField(value: RecipientField): { kept: RecipientField; dropped: string[] } {
  if (value === undefined) return { kept: undefined, dropped: [] };
  const list = Array.isArray(value) ? value : [value];
  const kept = list.filter((a) => !isPlaceholderEmail(a));
  const dropped = list.filter((a) => isPlaceholderEmail(a));
  if (Array.isArray(value)) return { kept, dropped };
  return { kept: kept.length ? kept[0] : undefined, dropped };
}

function hasAny(value: RecipientField): boolean {
  return Array.isArray(value) ? value.length > 0 : !!value;
}

/**
 * Strips placeholder addresses from `to` / `cc` / `bcc`.
 * Returns `null` when nothing deliverable is left in `to`, meaning the
 * message should not be sent at all.
 */
export function withoutPlaceholderRecipients<
  T extends { to?: RecipientField; cc?: RecipientField; bcc?: RecipientField },
>(message: T): { message: T | null; dropped: string[] } {
  const to = cleanField(message.to);
  const cc = cleanField(message.cc);
  const bcc = cleanField(message.bcc);
  const dropped = [...to.dropped, ...cc.dropped, ...bcc.dropped];
  if (dropped.length === 0) return { message, dropped };
  if (!hasAny(to.kept)) return { message: null, dropped };

  const next: Record<string, unknown> = { ...message, to: to.kept };
  if (message.cc !== undefined) {
    if (hasAny(cc.kept)) next.cc = cc.kept;
    else delete next.cc;
  }
  if (message.bcc !== undefined) {
    if (hasAny(bcc.kept)) next.bcc = bcc.kept;
    else delete next.bcc;
  }
  return { message: next as unknown as T, dropped };
}
