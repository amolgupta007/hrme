# Leaves and holidays

> Covers: half-day, comp-off, cancelling, holiday calendar. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Half-day leave on web (shipped 2026-09-03, PR #40)

Half-day leave was mobile-only from Phase D Slice 2 until PR #40 brought it to
the web (`e5fa4e2`). The DB columns, the shared math and the server path were
already there — only the web UI was missing.

- **Request dialog** (`src/components/leaves/leave-request-form.tsx`) no longer
  has its own `calcDays`; the duration preview, the exceeds-balance check and
  the submitted `days` all come from the shared `computeLeaveDays`, so the
  number shown can't drift from the number `requestLeave` persists.
- **Two chips**, mirroring the mobile sheet's model — no AM/PM (that would need
  a new column and a different `computeLeaveDays` contract).
- **A single-day request shows ONE chip.** Both flags on one date derive
  `1 - 0.5 - 0.5 = 0`, which `computeLeaveDays` rejects; `resolveHalfDayState`
  (`src/lib/leaves/half-day.ts`) makes that state unreachable rather than
  surfacing the error. The same file's `describeHalfDay` drives the `½` marker
  on the leaves table.
- `src/lib/leaves/half-day.ts` is a **plain module**, not `"use client"`
  (gotcha #78) — the dialog and the table both import it.
- **Balance is consumed fractionally**, so policy cards can read "7.5 of 8 days
  remaining". Payroll needed no change: LOP sums `leave_requests.days` and
  `lop_days` is numeric.
- Scoped to the dialog + table. Approval emails, the dashboard leave widget and
  the attendance report still show numeric days, which is already correct.

## Comp-off + cancelling approved leave (2026-10-12, branch `feat/comp-off-and-cancel-approved`)

- **Comp-off is a leave type (`leave_policies.type = 'comp_off'`) with NO balance.** Each request names the week-off/holiday worked (`leave_requests.comp_off_worked_date`) plus a required reason; the approval is the control. Admins add it in Settings → Leave Policies as "Comp-off (no balance)" (days_per_year forced to 0, approval forced on).
- **Rules** (pure, `src/lib/leaves/comp-off.ts`, shared by dialog + `requestLeave`): single day, full or half; worked day in the past and before the day off; worked day must be a week-off (employee > department > org) or non-optional holiday via `loadNonWorkingDates`. No week-off policy at any level → can't judge → allowed (approver decides). A failed week-off read is an error, never "allowed" (gotcha #102). No balance check, never `exceeds_balance`.
- **One worked day backs one live request**: app check + partial unique index `uq_leave_requests_comp_off_worked_date` (pending/approved only — cancelling frees the day).
- **Approver view**: `listLeaveRequests` adds `comp_off_attendance` ("Clocked 10:02–18:40 (8h 38m)" / "Device …" / "No attendance recorded") from `attendance_records` for the worked day.
- **Payroll**: paid leave (LOP is unpaid-type only) — no payroll change. **Mobile**: comp-off policies are filtered out of the mobile Leaves/Home policy lists (the sheet can't capture a worked day yet); existing comp-off requests still list.
- **Cancel approved leave** (`cancelLeave`, rules in `src/lib/leaves/cancel-rules.ts`): pending → employee / manager-of-record / admin; approved & not started → same; approved & started → admin only; approved **unpaid** leave touching a month whose payroll run is past draft → nobody (correct in a later month). Writes `cancelled_at` / `cancelled_by`; the update is conditional on the status judged and errors if it matched nothing (it used to report success on a silent no-op). Approved cancels email the approvers (and the employee when someone else cancelled) via `leave-cancelled.tsx`; pending cancels stay silent.
- **Migration `124`** applied to live HRme 2026-10-12 (type CHECK + `comp_off_worked_date`, `cancelled_at`, `cancelled_by` + the partial unique index). Additive; must precede the code (every cancel writes the new columns).

## Public holidays (PR 1, branch `feat/public-holidays`)

Admins manage the org's holiday calendar at **Settings → Holidays** (`holidays-section.tsx`). Spec: `docs/superpowers/specs/2026-10-07-public-holidays-design.md`.
- **Org-wide, one holiday per date** (`UNIQUE(org_id, date)`). `is_optional` = shown but a working day (claims arrive in PR 4). Migration **123** adds `source` (seed/preset/manual/csv), `created_by`, `updated_at`.
- **Presets** in `@jambahr/shared/holidays/presets` (one data file per year, source cited): National 2026/2027 (DoPT gazetted + restricted), Maharashtra 2026. Add a state or year as data only. Import merges same-date entries ("Independence Day / Milad-un-Nabi").
- **New orgs** get `coreSeedRows(today)` (13/yr core list, rest of this year + next), NOT the full gazetted list.
- Core seed + presets cover 2026-2027 only — add the next year's data files each autumn (new orgs get no seeded holidays for a year with no data).
- **One resolver:** `loadNonWorkingDays` (`src/lib/holidays/non-working-days.ts`, plain module) = mandatory holidays + effective week-off per employee for any range; payroll's `loadNonWorkingDates` wraps it. PRs 2–4 move leave counting, reports, late counting and the roster onto it.
- **Year-end nudge:** admins see "Set up your {next year} holidays" from 1 Nov when next year is empty.
- Live data fix 2026-10-07 (PR #68): five wrong seeded 2026 dates corrected in 6 orgs; Medialoop/PlayPause/Sakura seeded.

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#101** **Leave-request scoping is enforced server-side in `requestLeave`** (2026-07-17): the target employee must belong to the caller's org, and non-admins may only file for themselves (managers also for direct reports via `managerIdsOf`). The leaves page scopes the request-for dropdown the same way. The balance cards on `/dashboard/leaves` show the VIEWER's own usage (`listLeavePolicies` filters by the caller's `employeeId`) — before `078224c` they summed the whole org, so anyone's approved leave appeared to drain everyone's balance.
