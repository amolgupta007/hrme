# JambaHire (ATS)

> Covers: jobs, pipeline, LOI, offers, referrals, Indeed. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## JambaHire — ATS Module (`/hire/*`)

Business-tier, toggled per-org via `organizations.settings.jambahire_enabled`. Redirects to settings if disabled.

**Features**: Job postings with custom questions, candidate directory, 7-stage Kanban pipeline (Applied → Screening → Interview 1 → Interview 2 → Final Round → Offer → Hired), bulk stage moves, funnel analytics, interview scheduling (video/phone/in-person), structured feedback (4 rating scales + recommendation), Google/Outlook/ICS calendar links, offer letters with accept/decline token flow, AI job description generator via `@anthropic-ai/sdk`.

**Public pages** (no auth): `/careers/[org-slug]`, `/offers/[token]`. (Note: an `/hire/jobs/[id]/apply` route was referenced in earlier docs but never built; the first tokenised public apply is planned for the referrals module.)

**Access gate** (`src/lib/jambahire-access.ts`):
- `requireJambaHireAccess()` → admin/owner only, gated on `organizations.settings.jambahire_enabled`. Used by the `/hire/*` layout, every admin page, and `getHireAdminContext()` inside `src/actions/hire.ts` for read actions.
- `requireInterviewerAccess(scheduleId?)` → admins always; non-admins only if they have at least one assigned interview (or `scheduleId` matches their `employee_id`).
- All `/hire/*` reads (`listJobs`, `getJob`, `listCandidates`, `listApplications`, `listAllApplications`, `listInterviews`, `listOffers`) call `getHireAdminContext` → return `Unauthorized` for managers/employees. Mutations keep their existing `isAdmin`/`isManagerOrAbove` guards.
- RLS migration `009_jambahire_rls.sql` adds defense-in-depth policies on `jobs / candidates / applications / interview_schedules / interview_feedback / offers`. Activates if/when Clerk-JWT-to-Supabase wiring lands; currently advisory (service-role bypasses RLS by design).

**Interviewer view** (`/dashboard/my-interviews`): any role with `interview_schedules.interviewer_id = me` sees a slim list of their interviews + a feedback modal. Powered by `listMyInterviews()` which projects to a tight `MyInterview` shape (no salary, no other candidates, no other interviewers' feedback). Sidebar entry hides via `featureFlag: "jambahire"`.

**Referrals module** (env-flagged on `JAMBAHIRE_REFERRALS_ENABLED=true`):
- Migration `010_candidate_referrals.sql` adds `candidate_referrals` (status enum: `pending_apply | applied | in_review | interview | offer | hired | rejected | withdrawn`) + RLS policies (referrer SELECT/INSERT-own, admin full).
- Employee surface at `/dashboard/refer/*`: landing → `jobs` (open roles) → `jobs/[id]` (referral form) → `my-referrals` (own history with COARSE status only).
- Admin inbox at `/hire/referrals` (locked behind `requireJambaHireAccess`).
- Public token-scoped apply at `/apply/r/[token]` — pre-fills name/email from the referral row, creates `applications` row + links back to referral on submit.
- Coarse status mapping (`src/lib/referrals/status.ts`) is the single source of truth — referrers NEVER see fine-grained `pipeline.stage`, salary, other candidates, or other interviewers' feedback. Map: `pending_apply → submitted`, `applied/in_review → being_reviewed`, `interview/offer → progressing`, `hired → closed_hired`, `rejected/withdrawn → closed_no_match`.
- Self-referral check: candidate email matched against referrer's employee email. Duplicate-active check via partial unique index on `(org_id, job_id, lower(candidate_email)) WHERE status NOT IN ('rejected','withdrawn')`.
- Email on submit: `ReferralInviteEmail` to candidate (from `NOREPLY_EMAIL`, replyTo `FROM_EMAIL`). `ReferralReceivedEmail` to every active org admin/owner (from `FROM_EMAIL`, looked up via `employees.role IN ('owner','admin') AND status != 'terminated'`).
- Application-stage sync (`src/lib/referrals/sync.ts`): `updateApplicationStage`, `bulkUpdateApplicationStage`, and `rejectApplication` all call into the sync helper after the application row updates. The helper updates the linked referral via `applicationStageToReferralStatus`, but skips rows already in `rejected`/`withdrawn`/`hired` so admin overrides win. Failures are swallowed — referral sync never blocks core hire ops.
- Referrer-side withdraw: `MyReferralRowActions` client component renders a "Withdraw" link on `/dashboard/refer/my-referrals` rows whose `coarse_status` is `submitted` or `being_reviewed`. Past those, only admins can withdraw (and `hired` is non-withdrawable for everyone).
- Tokens: 32-byte URL-safe random via `crypto.randomBytes(32).toString('base64url')`. Stored in `candidate_referrals.tracking_token` (UNIQUE).
- Sidebar entry "Refer" gated on `referrals` feature flag, which is `jambaHireEnabled && JAMBAHIRE_REFERRALS_ENABLED === 'true'` (env+org compound).

All actions in `src/actions/hire.ts`.

### Pipeline overhaul (M1–M5, shipped 2026-05-17)

**Plan + milestone log:** `docs/superpowers/plans/2026-05-16-jambahire-pipeline-drag-drop-and-transitions.md`.
**Operator doc:** `docs/jambahire-pipeline-overhaul.md`.

**Stage flow** (now 8 stages + rejected): `applied → screening → shortlisted → interview_1 → interview_2 → final_round → offer → hired`. `shortlisted` is the new gate; LOI fires on `screening → shortlisted`.

**New libs (single source of truth, server + client both import):**
- `src/lib/hire/stage-direction.ts` — `computeDirection(from, to)` returns `forward | backward | reject | undo | initial`
- `src/lib/hire/transitions.ts` — `planActionsForTransition(direction, from, to)` returns the action checklist for the Confirm-Send popup
- `src/lib/hire/permissions.ts` — `canMoveStage(from, to, ctx)` enforces admin-anywhere / manager-own-job-interview-only
- `src/lib/hire/gates.ts` — `checkOfferToHiredGates(offer)` enforces offer.status === 'accepted' AND today >= joining_date (IST, day-precision)

**New dialogs:**
- `src/components/hire/confirm-transition-dialog.tsx` — unified popup (forward/backward/reject), reason + per-action checkboxes, Send / Skip All / Cancel
- `src/components/hire/application-detail-dialog.tsx` — lazy-loads the timeline on candidate-name click
- `src/components/hire/application-timeline.tsx` — vertical chrono timeline component
- `src/components/hire/convert-to-employee-dialog.tsx` — opens on drag offer→hired (both gates pass), prefilled from offer
- `src/components/hire/offer-status-chip.tsx` — draft/sent/accepted/declined/expired/revoked chip with relative time

**Drag-drop:** `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`. Pointer (5px distance), Touch (200ms long-press), Keyboard sensors. Dropdown fallback kept on every card.

**New email templates** (all from `NOREPLY_EMAIL` with reply-to `FROM_EMAIL`; **never include `rejection_reason` text** per `memory/feedback_rejection_email_internal_reason.md`):
- `candidate-ack.tsx` (applied → screening)
- `interview-next-round.tsx` (interview transitions, takes `roundLabel` prop)
- `rejection-early.tsx`, `rejection-postinterview.tsx`, `rejection-postoffer.tsx` (stage-aware rejections)
- `loi-invite.tsx` (M4 — candidate accept/decline buttons → `/loi/[token]`)
- `manager-shortlist-notify.tsx` (M4 — fires on LOI accept, not on drag; currently goes to all org admins; M6 target = hiring_manager_id)
- `hire-onboarding-handoff.tsx` (M5 — welcome candidate as employee)
- `offer-revoked.tsx` (M5 — sorry-we-pulled-back, no internal reason)

**New public route:** `src/app/loi/[token]/page.tsx` (no Clerk; `/loi(.*)` added to middleware public matcher). Handles `?response=accept|decline` querystring for one-click email CTA.

**New cron:** `src/app/api/cron/loi-expiry/route.ts` — see Cron Jobs table below.

**Server action surface (in `src/actions/hire.ts`):**
- `updateApplicationStage(id, stage, opts?: { comment? })` returns `{ transitionId }`. Enforces canMoveStage + hard-blocks `hired → anything` + blocks backward-from-sent-offer + requires comment on backward.
- `bulkUpdateApplicationStage(ids[], stage, opts?: { comment? })` returns `{ transitionIds }`. Admin-only.
- `rejectApplication(id, reason)` returns `{ transitionId }`. Reason required.
- `dispatchStageTransitionSideEffects(transitionId, enabledKeys[])` — runs the user-confirmed subset, writes `side_effects_status` JSONB.
- `getApplicationTransitions(applicationId)` — hydrated with actor names in one round trip.
- `sendLOI(applicationId)` — generates token, sets pending, sends email.
- `respondToLOI(token, 'accept' | 'decline')` — public; on accept advances stage + notifies admins; on decline auto-rejects with reason "LOI declined".
- `convertOfferToHire(applicationId, payload)` — admin only, enforces both gates, creates employees row atomically, fires Clerk invite + welcome email.
- `revokeOffer(offerId, reason)` — admin only, sets status='revoked', sends offer-revoked email.
- `getHirePrefillData(applicationId)` — one-call hydration for the convert-to-employee wizard (offer + candidate + departments + potential managers).
- `listPotentialHiringManagers()` — powers the hiring-manager picker in the job dialog.

**Pipeline UX summary:**
- Forward drag with no actions → toast + done.
- Forward drag with email actions (e.g. applied → screening) → optimistic move, popup with checkboxes, Send / Skip All.
- Backward → prompt-first (no optimistic move) with required comment.
- Reject → prompt-first with required internal reason + email checkbox (internal reason NEVER in candidate email).
- `screening → shortlisted` → LOI flow (popup → sendLOI → card stays in Screening with amber `LOI pending` chip until candidate responds via public page).
- `offer → hired` → gate check → ConvertToEmployeeDialog wizard → employees row + Clerk invite + welcome email.
- `hired → anything` → hard-blocked.

**Permissions matrix (`canMoveStage`):**
| Role | Forward | Backward | Reject | Bulk |
|---|---|---|---|---|
| owner/admin | all | yes (reason required) | yes (reason required) | yes |
| manager | own-job only, screening↔shortlisted↔interview pipeline only | no | no | no |
| employee | none | no | no | no |

---

### Indeed Integration (feat/indeed-integration, pending go-live)

Jobs board connector allowing JambaHR to post open roles to Indeed and receive applicants inbound. Ships inert behind `INDEED_LIVE=true` — **Indeed must approve JambaHR as an ATS partner before the live client is activated**.

**Schema**: migration `068_indeed_job_sync.sql` adds five columns to `jobs`: `indeed_enabled`, `indeed_job_id`, `indeed_status` (CHECK `pending`/`posted`/`expired`/`error`, nullable), `indeed_synced_at`, `indeed_sync_error`. Migration **applied to live DB 2026-06-19** (version `20260619015705`).

**Boundary module** (`src/lib/indeed/`): `types.ts` (Zod schemas + TypeScript types), `signature.ts` (HMAC-SHA1 verify), `job-mapper.ts` (job row → Indeed posting payload), `application-mapper.ts` (Indeed webhook payload → `MappedApplication`), `oauth.ts` (client credentials token fetch), `client.ts` (real HTTP client), `sandbox.ts` (no-network stub), `index.ts` (factory), `sync.ts` (push/expire), `ingest.ts` (webhook → DB).

**Client factory**: `getIndeedClient()` (`src/lib/indeed/index.ts`) returns the sandbox unless `INDEED_LIVE=true` AND `INDEED_CLIENT_ID` AND `INDEED_CLIENT_SECRET` are all set.

**Env vars**: `INDEED_LIVE`, `INDEED_CLIENT_ID`, `INDEED_CLIENT_SECRET`, `INDEED_APPLY_SHARED_SECRET`.

**Outbound**: per-job "Post to Indeed" toggle (`toggleIndeedPosting`) writes `indeed_enabled`; `pushJobToIndeed` (`src/lib/indeed/sync.ts`) runs via `waitUntil` on job create/update/status-change. An active+enabled job is upserted (`indeed_status='posted'`); disabling the toggle or pausing/closing a previously-posted job expires it via `client.expireJob` → `indeed_status='expired'`. Reconcile cron `/api/cron/indeed-sync-reconcile` (`45 4 * * *` UTC) re-pushes `indeed_enabled` jobs that are `error`/`pending`/never-synced.

**Inbound**: `/api/webhooks/indeed` verifies `X-Indeed-Signature` (HMAC-SHA1, `INDEED_APPLY_SHARED_SECRET`) → `webhook_events` dedup → `ingestIndeedApplication`. Applicants land as `candidates.source='indeed'` + `applications.stage='applied'`, entering the normal pipeline. Résumés are stored in the `documents` Supabase bucket.

**Dev helper**: `simulateIndeedApplication(jobId)` (sandbox only) fires a signed sample payload at the local webhook route — lets you exercise the full inbound path without a real Indeed account.

**Tests**: `tests/indeed/signature.test.ts`, `tests/indeed/job-mapper.test.ts`, `tests/indeed/application-mapper.test.ts` (all pure unit, no network/DB).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#19** **JambaHire enable flag**: Toggled via `organizations.settings.jambahire_enabled`. Missing/false → redirect to settings. To seed: `UPDATE organizations SET settings = settings || '{"jambahire_enabled": true}'::jsonb WHERE clerk_org_id = '...'`.
- **#20** **Offer token**: UUID generated server-side. `/offers/[token]` is unauthenticated — don't expose candidate PII beyond accept/decline needs.
- **#22** **AI JD generation**: Requires `ANTHROPIC_API_KEY` in Vercel env vars. Fails silently if missing.
- **#23** **Calendar ICS download**: `downloadICS()` uses `URL.createObjectURL` — client-side only, don't call from server components.
- **#24** **Interview feedback upsert**: Unique on `(schedule_id, interviewer_id)` — submitting twice updates existing row.
- **#27** **LinkedIn share URL**: Points to org's careers page, not individual job — LinkedIn share dialog doesn't support deep-linking to specific jobs.
- **#48** **JambaHire rejection emails NEVER include the internal reason**: `applications.rejection_reason` + `candidate_stage_transitions.comment` are audit-only. The candidate-facing templates (`rejection-early.tsx`, `rejection-postinterview.tsx`, `rejection-postoffer.tsx`, `offer-revoked.tsx`) accept only `{ candidateName, orgName, roleTitle }` — do NOT thread `rejection_reason` through. See `memory/feedback_rejection_email_internal_reason.md`.
- **#49** **LOI flow stages the card visually in Screening**: When admin drags `screening → shortlisted`, `sendLOI` writes the token + sets `loi_status='pending'` but the application's `stage` stays as `screening` until the candidate accepts via `/loi/[token]`. The pipeline UI renders the amber `LOI pending` chip and locks the drag handle. `respondToLOI` (public, candidate-actor audit) does the actual stage advance. Decline auto-routes to `rejected` with `rejection_reason='LOI declined'`.
- **#50** **`offer → hired` is double-gated**: `checkOfferToHiredGates` in `src/lib/hire/gates.ts` is the single source of truth (server + client both import). Gate A = `offer.status === 'accepted'`. Gate B = `today >= offer.joining_date` (IST, day-precision). Bypass requires editing the offer's `joining_date`. The drag opens `ConvertToEmployeeDialog`; the wizard's submit calls `convertOfferToHire` which re-checks both gates server-side.
- **#51** **`hired → anything` is hard-blocked**: To unmake a hire, terminate the employee from `/dashboard/employees`. Server returns an error; client also pre-checks. There's no "undo hire" path — the `employees` row + Clerk invite are real.
- **#52** **Audit log writes are best-effort, never block**: `writeStageTransition` in `src/actions/hire.ts` swallows insert failures and logs a warning. The stage update itself succeeds even if the audit row fails (e.g. `candidate_stage_transitions` table missing). Per-action `side_effects_status` JSONB on each row records sent / skipped_by_user / failed for the M3 Confirm-Send popup.
- **#53** **JambaHire pipeline overhaul (M1–M5) requires 6 migrations to run in order**: `012` → `013` → `scripts/backfill-stage-transitions.sql` → `014` → `015` → `017`. (`016` reserved-then-skipped.) Without `013`, every move silently logs an audit-write warning. Without `014`, LOI fields are missing and `sendLOI` errors. Without `015`, hiring-manager picker writes fail. Without `017`, `revokeOffer` errors on the CHECK constraint.
