# Email and scheduled jobs

> Covers: Resend senders, onboarding automation, all cron routes. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Email Notifications — Resend

**Sender constants** (always import from `src/lib/resend.ts`, never hardcode):
- `FROM_EMAIL` → `support@jambahr.com` (transactional: leaves, doc reminders, payment alerts)
- `FOUNDER_EMAIL_FROM` → `amol@jambahr.com` (founder alerts, welcome, nudges)
- `NOREPLY_EMAIL_FROM` → `noreply@jambahr.com` (offer letters, status notifications)

**Leave flow**: `requestLeave()` → email to all managers/admins. `approveLeave/rejectLeave()` → email to employee.

**Onboarding automation** (triggered by Clerk `organization.created` webhook):
- Seeds: Casual (8d), Sick (8d), Earned/PL (18d), Unpaid (0d) leave policies + 13 Indian holidays
- Sends: founder alert email + welcome email to new client

**Nudge cron** (daily 9:30am IST = `30 3 * * *` UTC): Day 1/3/5 nudge emails, Day 7 upgrade push

**Other**: Weekly doc acknowledgment reminders (Monday 9am IST), payment failure alerts

## Cron Jobs (Vercel)

| Route | Schedule (UTC) | IST | Purpose |
|-------|----------------|-----|---------|
| `/api/cron/doc-reminders` | `0 9 * * 1` | Mon 2:30pm | Email employees with unacknowledged required docs |
| `/api/cron/training-reminders` | `0 9 * * 3` | Wed 2:30pm | Overdue training nudges |
| `/api/cron/onboarding-nudges` | `30 3 * * *` | 9:00am | Day 1/3/5/7 nudge emails for new orgs |
| `/api/cron/billing-grace-period` | `0 4 * * *` | 9:30am | Subscription grace-period downgrade sweep |
| `/api/cron/webhook-events-cleanup` | `0 5 * * 0` | Sun 10:30am | Drop `webhook_events` rows older than 30 days |
| `/api/cron/attendance-auto-clockout` | `30 18 * * *` | 12:00am | Close attendance shifts where employee forgot to clock out (uses per-org `standard_workday_hours`, capped at 23:59 of the same date; sets `auto_closed=true`, `source='auto_close'`) |
| `/api/cron/social-agent-generate` | `0 4 * * 1,3,5` | Mon/Wed/Fri 9:30am | Generate one LinkedIn draft via Claude + Cloudflare Flux. Gated on `SOCIAL_AGENT_ENABLED=true`. |
| `/api/cron/social-agent-publish-check` | `0 5 * * *` | 10:30am | Reconcile Buffer post statuses → DB; mark `published`/`failed` and email on failure. (Daily — set when Vercel Hobby limited crons to once-per-day; the team is on Pro as of 2026-12-27; inline reconciliation on page-load is a future improvement.) |
| `/api/cron/loi-expiry` | `15 4 * * *` | 9:45am | M4 — flips JambaHire `applications.loi_status` from `pending` to `expired` where `loi_expires_at < now()`. No email sent on expiry (admin can resend from the card). |
| `/api/cron/jambageo-followup-reminders` | `30 3 * * *` | 9:00am | Email staff with `leads.follow_up_date = today` (one digest per recipient) |
| `/api/cron/jambageo-retention-sweep` | `0 19 * * *` | 12:30am | Delete `location_pings` older than per-employee retention (Phase 1 no-op; ready for Phase 2 mobile pings) |
| `/api/cron/late-policy-reconcile` | `0 20 * * *` | 1:30am | Recompute current-IST-month late-day counts for enabled late policies; upsert missed `late_policy_flags` (never re-flags `overridden`). Safety net for the inline clock-in flagging. |
| `/api/cron/ownership-transfer-expiry` | `30 4 * * *` | 10:00am | Flip `ownership_transfers` rows past `expires_at` from `pending` to `expired`; clean up unlinked placeholder employees (clerk_user_id null + role 'admin'). |
| `/api/cron/device-health-check` | `0 5 * * *` | 10:30am | **Internal/founder-only** alert when a registered biometric device has been silent ≥12h (or never connected, after a 24h install grace). **Customers are deliberately NOT emailed** — an automated "your attendance is broken" message is alarming and pre-empts a direct conversation; adding org admins is an explicit product decision, not a config tweak. Re-alerts daily until it reconnects; `devices.silence_alerted_at` de-dupes and is cleared on recovery. Pure logic in `@jambahr/shared/attendance/device-health`. |

All cron routes require `Authorization: Bearer CRON_SECRET` header. `CRON_SECRET` env var must be set in Vercel.

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#25** **Onboarding nudge cron**: Uses ±12hr window around days 1/3/5/7 to handle cron drift.
- **#26** **Default leave policies on signup**: Seeded in Clerk webhook. If webhook fires before org row exists in Supabase, manually run the SQL.
- **#28** **`resend.ts` sender constants**: Import `FROM_EMAIL`, `FOUNDER_EMAIL_FROM`, or `NOREPLY_EMAIL_FROM`. Never hardcode addresses in action files.
