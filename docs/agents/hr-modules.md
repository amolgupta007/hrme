# Announcements, dashboard, grievances, feedback, reviews, training

> Covers: the smaller HR modules. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Announcements — audience targeting + required acknowledgement (2026-09-30, branch `feat/announcement-ack`)

Admins can target an announcement at **Everyone** (default) or departments ∪ employees, and toggle **Require acknowledgement** (optional due date). Spec: `docs/demo/announcement-acknowledgement-prompt.md`.

- **Migration `109`** (applied to live HRme via MCP): `announcements.{category, audience_type, ack_required, ack_due_date, content_version, ack_version, archived_at}` + the `updated_at` trigger the table never had. Tables: `announcement_versions` (exact text per version), `announcement_targets`, `announcement_recipients` (audience **snapshot at publish**, carries the reminder cooldown), `announcement_acknowledgements` (append-only). `category` did NOT exist before 109 — the dashboard + mobile Home queries selecting it had been failing silently.
- **Immutability is a trigger, not RLS** (`announcement_ack_guard`): UPDATE always raises; DELETE raises while the announcement, employee and org all still exist, so direct tampering fails even for the service role but lifecycle cascades still purge. Deleting an announcement that has acks **archives** it (`archived_at`) instead.
- **Versioning**: an ack stores the `content_version` the employee read; it satisfies the announcement if `version >= ack_version`. Every title/body edit bumps `content_version`; a "require re-ack" edit also moves `ack_version`, a "minor fix" doesn't. Unique `(announcement_id, employee_id, version)` makes acknowledging idempotent (23505 → success).
- **Audience** is frozen once ack is required (edit UI locks it). Late joiners are offered via an "Add them" banner on `/dashboard/announcements/[id]` that renders **only when there are any**. Leavers (`terminated`/`inactive`) drop out of the denominator; `on_leave` stays in.
- **Reminders**: `remindAnnouncementAck` — in-app + push (`notifications` type `announcement`) + Resend batch email (`announcement-ack-reminder.tsx`), 24h per-recipient cooldown stamped **before** sending.
- **Code**: actions `src/actions/announcements.ts`; pure/raw-org-id helpers in `src/lib/announcements/` (`ack-status`, `visibility`, `pending`, `notify`, `export`, `categories`) — plain modules, never `"use server"` (gotcha #85). Visibility (`filterVisibleAnnouncements`) also gates the dashboard banners + mobile Home card. Badge count = `PendingCounts.announcements`.
- **Types** for 109 were hand-added to `database.types.ts` in generator format (no CLI token locally); a real `db:generate` should reproduce them.
- **Archived announcements (2026-12-11):** archived ones are hidden everywhere, so admins get an **Archived announcements** panel at the bottom of `/dashboard/announcements` (`archived-panel.tsx`) listing who archived each and when, with **Restore** (`listArchivedAnnouncements` / `restoreAnnouncement`, owner/admin, org-scoped; restore is conditional on `archived_at` being set and errors otherwise). `deleteAnnouncement` stamps `announcements.archived_by` (migration **129**); rows archived before that show no archiver. Prompted by Medialoop's three Diwali announcements, archived 13 Nov by an unknown admin and restored 11 Dec.
- **Not built**: mobile acknowledge flow (mobile Home still shows announcements, no ack button), automatic reminder cron, attachments/expiry. Documents' own acknowledgement flow is unchanged.

## Dashboard: WFH this week + birthdays & anniversaries (shipped 2026-10-02, PR #54)

Two cards on `/dashboard` for **every role**, org-scoped, fed by `getTeamUpcoming()` (`src/actions/team-upcoming.ts`); components in `src/components/dashboard/team-upcoming-cards.tsx`.
- **Working from home · next 7 days:** approved `wfh_requests`, grouped by day. Hidden unless the org's WFH policy is on. Remote staff are deliberately **not** shown, because they never request.
- **Birthdays & work anniversaries:** next 14 days, today highlighted. Birthdays show the day only, **never the year or age**. Anniversaries need at least one full year. 29 Feb → 28 Feb in non-leap years. Pure logic: `@jambahr/shared/people/celebrations` (`upcomingCelebrations`).

## Grievances Module (`/dashboard/grievances`)

Feature-flagged via `organizations.settings.grievances_enabled`. Three tabs:
- **Submit**: Any user. Issues `GRV-XXXXXX` tracking token.
- **Track**: Any user. Enter token to see status + admin notes.
- **Inbox**: Admins see all grievances. Others see own non-anonymous submissions only.

Anonymous submissions: `employee_id = null`, never recoverable. Only managers/employees (not admins) see own submissions in "My Submissions" — RBAC exception vs other modules.

The "My Submissions" tab is **always visible** for non-admins (renders empty state when no submissions). Empty state explicitly tells the user that anonymous submissions only appear via Track Status token lookup.

## Feedback Module (`/dashboard/feedback`)

Available to **all roles**. Users send bug reports, feature requests, or freeform feedback via a single dialog reachable from:
- the **avatar dropdown** (Clerk `<UserButton.Action>` mounted in `src/components/layout/sidebar.tsx`)
- the **`Cmd/Ctrl+/` keyboard shortcut** (listener in `src/components/feedback/report-feedback-trigger.tsx`)

The dialog auto-captures `page_url`, `user_agent`, and snapshots the reporter's role. Optional screenshot upload goes to public Supabase bucket `feedback-screenshots`.

On submit:
- Row inserted into `feedback_reports` (org-scoped)
- Best-effort founder alert email via `FOUNDER_EMAIL_FROM` (`amol@jambahr.com`), template `feedback-received.tsx`
- Rate-limited to 5 submissions per 15 minutes per user

Triage happens at **`/superadmin/feedback`** — founder-only, gated by `SUPERADMIN_SESSION_TOKEN`/`SUPERADMIN_SECRET` cookie via `isSuperadminAuthenticated()`. Org admins do NOT have a per-org feedback inbox in v1.

Lifecycle: `new → triaged → in_progress → resolved | wontfix`. Reporter sees `admin_notes` on their `/dashboard/feedback` row.

Anonymous submissions are explicitly **not** supported (use the grievances module for that flow).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#13** **Training course categories**: Only `ethics`, `compliance`, `safety`, `skills`, `onboarding`, `custom` — check constraint rejects others.
- **#14** **Training enrollment status**: Only `assigned`, `in_progress`, `completed`, `overdue` — `not_started` is invalid.
- **#29** **Grievances enable flag**: `organizations.settings.grievances_enabled`. To enable: `UPDATE organizations SET settings = settings || '{"grievances_enabled": true}'::jsonb WHERE clerk_org_id = '...'`.
- **#30** **Grievances anonymous**: `is_anonymous = true` → `employee_id = null`. Cannot be de-anonymized. "My Submissions" filters by `employee_id` so anonymous entries never appear there.
- **#31** **Grievances RBAC**: `manager` falls through to employee path — only sees own submissions. Different from other modules where managers have elevated access.
- **#35** **Profile field-level errors**: `updateMyProfile` / `updateEmergencyContact` return `ProfileSaveResult` with optional `fieldErrors: Record<path, message>`. Emergency-contact keys are namespaced (`emergency.name`, etc.). The client renders red border + AlertCircle on each input that's in the map. Pattern reusable for other forms.
- **#36** **Reviews `goals` JSONB shape**: Two formats coexist — legacy array `[{title,status}]` (from old self-review submits) and new object `{items, self_competency_ratings, manager_competency_ratings}`. Always pass through `normalizeGoalsData()` before reading or writing. `submitSelfReview` and `submitManagerReview` both write the unified object format and preserve the other side's competency ratings + ad-hoc goals (do NOT overwrite the entire `goals` column).
- **#37** **Reviews list view-mode comments**: The dialog's `comments` state must initialize to `self_comments` in view mode (was previously `manager_comments`, which made it look like the self review was overwritten). The view dialog renders Self Comments and Manager Comments as two separate read-only blocks.
- **#38** **Reviews stale data on cycle switch**: `reviews-client` refetches `listCycleReviews(activeCycleId)` via `useEffect` whenever the active cycle changes (and after successful dialog submit via `onSuccess`). Don't rely on the server-rendered `cycleReviews` prop for the cycle the user navigates to.
- **#39** **Onboarding card visibility**: Hide the dashboard onboarding card only when `totalComplete === totalEnabled`. Do **not** hide on `allRequiredComplete` alone — orgs may configure 0 required steps (then `[].every()` is true), or have remaining optional steps.
- **#44** **Employee dashboard cards**: For `role === "employee"`, `getDashboardData` populates `myActiveObjectives`, `myLatestReview`, `upcomingHolidays`. The page renders three personalised cards and hides the org-wide "Active Review Cycles" list. Stat cards remain role-aware (no Total Employees for employees).
- **#45** **`feedback-screenshots` bucket**: Must be created via `INSERT INTO storage.buckets (id, name, public) VALUES ('feedback-screenshots', 'feedback-screenshots', true)` before deploying — not in migration 011 because storage DDL is environment-specific.
- **#46** **Feedback dialog mounting**: `<ReportFeedbackTriggerRoot>` is mounted at the dashboard layout. It does NOT exist on public pages (`/`, `/sign-in`, `/blog`, `/careers`, `/offers`, `/apply/r`). Feedback can only be submitted from inside `/dashboard/*`.
- **#47** **Feedback Cmd+/ inside form fields**: To avoid hijacking text-input shortcuts, the listener requires `Shift+Cmd/Ctrl+/` when focus is inside an `<input>` or `<textarea>`. Outside text fields, plain `Cmd/Ctrl+/` works.
