# Late-arrival policy

> Covers: lateness, penalty ladder, bonus block, WhatsApp. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Late-Punch Policy Module (Settings → Attendance) — shipped 2026-06-16

Optional, per-org rule: employees who clock in late more than N days in an IST calendar month become bonus-ineligible that month; notified via email + WhatsApp. Off by default (`late_policies.enabled`). Whole feature dark when disabled. Spec/plan/operator doc: `docs/superpowers/specs/2026-06-16-late-punch-policy-design.md`, `docs/superpowers/plans/2026-06-16-late-punch-policy.md`, `docs/late-punch-policy.md`.

**Lateness** (computed at clock-in inside `clockIn` via `waitUntil`, non-blocking): late ⇔ `clock_in_at` IST > `shift.start_time + grace_minutes`; falls back to the rule's `fallback_cutoff_time` when the employee has no shift; **overnight shifts NOT evaluated in v1**. Writes `attendance_records.{is_late, late_minutes, late_policy_id}`. Pure helper `computeLateness` in `src/lib/attendance/lateness.ts`.

**Monthly flagging**: when the count of `is_late` rows in the IST month reaches `threshold_days`, upsert `late_policy_flags` (`status='flagged'`, unique on `(org_id, employee_id, month)`). Never re-flags an `overridden` month.

**Consequence (bonus block)**: `addPayrollLineItem` rejects `category='bonus'` for a flagged employee in the run's month unless `override:true`. Admin overrides via the Payroll "Bonus-ineligible · N late days" badge (reason required) → `overrideLateFlag` flips `status` to `overridden`. Only `bonus` is blocked; allowances/reimbursements/overtime/other and tax math are unaffected.

**Targeting**: covered employees = (members of targeted departments) ∪ (targeted employees), via `late_policy_targets`; empty = nobody. Helper `resolveCoveredEmployeeIds` in `src/lib/attendance/late-policy-targets.ts`. UI is a nested department+employee multi-select.

**Notifications** (`src/lib/attendance/late-policy-dispatch.ts` — plain module, NOT a server action; best-effort, idempotent claim-then-send keyed on `late_punch_notifications` unique `(attendance_record_id, kind, channel)`): kinds `late` / `warn` (at `warn_at`, below threshold) / `threshold`. Email always available (Resend, `FROM_EMAIL`); WhatsApp only when the org has an active provider AND `employees.whatsapp_opt_in=true` AND a phone. Which kinds fire is decided by `planNotificationKinds` (`src/lib/attendance/late-policy-notify.ts`). Email templates: `late-punch-alert.tsx`, `bonus-ineligible-alert.tsx`.

**WhatsApp — per-org BYO adapter registry** (`src/lib/whatsapp/`): `resolveProvider(cfg)` returns an `aisensy` / `wati` / `centralized` adapter; `omni` and `meta` return null (Omni adapter deferred until its API is confirmed). Per-org config in `org_whatsapp_credentials` (API key AES-256-GCM encrypted, reusing `RAZORPAYX_CRED_ENCRYPTION_KEY`). Centralized fallback via env: `WHATSAPP_CENTRALIZED_{PROVIDER,API_KEY,ENDPOINT,TPL_LATE,TPL_INELIGIBLE,TPL_WARN}`. Three Meta-approved **Utility** templates required: `late_punch_alert`, `bonus_ineligible_alert`, `late_warning`. No provider configured → email-only, no errors. Actions in `src/actions/whatsapp-credentials.ts` (`getWhatsAppCredentials` exposes only `hasApiKey`, never the secret; `sendTestWhatsApp`).

**Config UI**: Settings → Attendance → "Late Policy" card + "WhatsApp provider" card (admin + `attendanceEnabled` only). Policy actions in `src/actions/late-policy.ts` (`getLatePolicy`, `upsertLatePolicy`, `getLateFlagsForMonth`, `overrideLateFlag`). Profile gains a WhatsApp opt-in consent toggle (`employees.whatsapp_opt_in`).

**Migrations 061–065** (applied to live HRme DB via MCP): `late_policies` + `late_policy_targets` (061), `late_policy_flags` (062), `late_punch_notifications` (063), `org_whatsapp_credentials` (064), `attendance_records.{is_late,late_minutes,late_policy_id}` + `employees.{whatsapp_opt_in,whatsapp_opt_in_at}` (065). RLS uses the Clerk-JWT pattern; service-role bypasses by design.

**Cron**: `/api/cron/late-policy-reconcile` (daily — see Cron Jobs table).

**v1 limitations**: overnight shifts not evaluated; calendar-month period only; single org-wide rule (targeting selects who it covers); Omni WhatsApp adapter pending. (Salary-band deductions shipped later via migrations 089/090; the leave-deduction ladder via 111 — see below.)

### Late-arrival penalty ladder + lateness for all punch sources (2026-09-30, branch `feat/late-penalty-ladder`)

Spec: `docs/demo/late-arrival-penalty-rules-prompt.md`; email reference `docs/demo/Attendance_Warning_Email_Templates.pdf`.

- **Lateness is now computed for EVERY punch source.** It used to run only on the web clock-in, so biometric (ADMS) and mobile staff were never marked late and every late rule was inert for them (TMP Wagholi had salary bands enabled with 0 late rows ever). `recomputeAttendanceDay` now calls `evaluateDayLateness` (`src/lib/attendance/late-evaluation.ts`); the month step (flags, ladder, emails) is deferred via `waitUntil` so ingestion stays fast. Corrections/voids re-evaluate the day.
- **Go-live guard:** `late_policies.evaluate_from` — days before it are never evaluated. Stamped when a policy is switched on, and set to the apply date for existing policies by migration 111, so the fix never back-dates penalties.
- **One definition of "counts":** `loadCountableLates` (`src/lib/attendance/late-counting.ts`) over the pure `countableLates` (`@jambahr/shared/attendance/late-eligibility`): is_late AND not excused, not a week-off (employee > department > org), not a non-optional holiday, not an approved-leave day, not before go-live. Used by the evaluator, the nightly cron and payroll's salary bands.
- **Ladder** = consequence `leave_deduction`: pure `planLateLadder` (`@jambahr/shared/attendance/late-ladder`) → `applyLateLadder` (`late-ladder-apply.ts`). Warning once at `ladder_warning_at`; deduction at every `ladder_deduct_at`th late (`ladder_repeat`); **CL first, then LOP** (0.5 left → 0.5 CL + 0.5 LOP; none → all LOP). `late_penalty_events` is unique per (org, employee, month, kind, occurrence) — reruns are no-ops. The count falling reverses a step (CL credited back, LOP removed); if the month's payroll is paid/disbursing and LOP is involved → `needs_review`. Waived steps are never re-applied.
- **CL goes through an append-only ledger** (`leave_adjustments`, UPDATE/direct DELETE blocked by trigger). Every balance reader folds it in via `src/lib/leaves/balance.ts` (`loadLeaveAdjustmentUsage` returns ledger movement as used-days rows). Insights leave utilisation deliberately excludes it. **LOP** goes into the existing `payroll_entries.late_penalty_days/_deduction` (payslips now show "Late-arrival penalty").
- **Emails** (`late-arrival-notice.tsx`): warning / deduction / lop / partial / correction, from `JambaHR <noreply@>`, employee To, reporting managers CC (+ owners/admins if `ladder_cc_admins`); phone-only staff get the in-app/push `late_penalty` notification and `email_status='skipped_no_email'`.
- **Admin**: Attendance → **Late arrivals** tab (`late-penalties-tab.tsx`) — excuse a day (`excuseLateDay`, reason required), waive a deduction (`waiveLatePenalty`, reason required). Employees see `MyLateBanner`.
- **Cron** `/api/cron/late-policy-reconcile` is now the source of truth: re-derives lateness from go-live and re-runs the month (current month + previous month during days 1–5).
- **Also fixed:** bonus block only under block_bonus/both; Waive creates a missing flag; threshold email worded by consequence (WhatsApp bonus template only when the bonus is blocked); flags drop when the count falls back under the threshold.
- **Known gap:** `/api/mobile/directory/[id]` selects the non-existent `leave_requests.leave_type`, so a mobile person profile's recent-leaves list is silently empty (same class as #42).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#84** **Late-policy WhatsApp is per-org BYO + email fallback**: WhatsApp sends nothing until an org configures an active provider in `org_whatsapp_credentials` (or sets the `WHATSAPP_CENTRALIZED_*` env vars for the centralized adapter) AND the 3 Utility templates are Meta-approved AND the employee has `whatsapp_opt_in=true` + a phone. Otherwise the late policy runs **email-only with no errors**. The `omni` provider is a deferred stub — `resolveProvider` returns null for it.
- **#85** **Late-policy secret/PII helpers must stay OUT of `"use server"`**: `loadProviderConfig` (returns a decrypted WhatsApp key) lives in `src/lib/whatsapp/load-config.ts` and `dispatchLateNotifications` (sends + handles employee PII) lives in `src/lib/attendance/late-policy-dispatch.ts` — both plain modules. Any `export` from a `"use server"` file becomes a browser-callable RPC, so moving these into `src/actions/` would expose the secret/PII. (Caught in pre-merge code review; mirrors the `disbursement-reconcile.ts` precedent.)
- **#86** **Lateness skips overnight shifts in v1**: `computeLateness` returns `evaluated:false` for `is_overnight` shifts (and when there's no shift AND no `fallback_cutoff_time`). Those punches are never marked late. Boundary-wrap handling is deferred.
- **#87** **Bonus block reads `late_policy_flags`; override is a separate action**: `addPayrollLineItem` blocks `category='bonus'` for a `status='flagged'` employee in the run's `month` unless `override:true`. The normal admin path is the Payroll badge → `overrideLateFlag` (flips to `overridden`); the `override` arg on the line item is the secondary escape hatch. Only `bonus` is blocked.
- **#88** **Late-policy counting is IST calendar-month**: the clock-in path counts `is_late` rows with `date` in `[YYYY-MM-01, recordDate]`; the reconcile cron bounds `[YYYY-MM-01, YYYY-MM-31]`. One policy per org (DB-unique on `org_id`); flags unique on `(org_id, employee_id, month)`.
