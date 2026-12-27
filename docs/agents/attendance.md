# Attendance

> Covers: clock in/out, shifts, roster, overtime, week-off, reminders, web-only mode, WFH, location, reports. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Attendance Module (`/dashboard/attendance`)

Feature-flagged via `organizations.settings.attendance_enabled`. Optional payroll integration via `attendance_payroll_enabled`.

- **Clock in / clock out** by an employee themselves (web). Each click writes a row in `attendance_records` (one row per `(employee_id, date)`).
- **Team Today** tab for managers (`isManagerOrAbove`) showing org-wide presence.
- **Working Hours setting** (admin-only card at top of page): `organizations.settings.attendance.standard_workday_hours` (1–16 hours, default 8). Edited inline via `updateAttendanceSettings`.
- **Auto Clock-Out cron** (`/api/cron/attendance-auto-clockout`) at `30 18 * * *` UTC = 00:00 IST. Closes any prior-IST-day shift where `clock_in_at IS NOT NULL AND clock_out_at IS NULL`:
  - `clock_out_at = min(clock_in_at + standard_workday_hours, end_of_date_IST)`
  - `auto_closed = true`, `source = 'auto_close'`
  - Skips orgs with `attendance_enabled = false`
  - Idempotent (re-checks `clock_out_at IS NULL` at update time)
- **Reports tab** (admin-only, shipped 2026-07-30): period presets/custom range (≤92 days) + department filter → preview totals, landscape PDF (employee×date matrix with source markers d/m/w/* + day states W/H/L/A, then per-employee punch-pair detail) via `GET /api/reports/attendance/pdf` (streams, `maxDuration=60`), CSV client-side. Pure assembly in `src/lib/reports/attendance-report.ts` (paginated fetch in `fetch-report-data.ts` — range queries page at 1000 rows; the older `getDailyAttendance` still truncates at 1000, known issue).

### Phase 1 — Shifts + Week-Off (PRD 01, shipped 2026-06-07)

- **Shift Master** at Settings → Attendance → Shift Master. Each shift has name,
  start/end (auto-detects overnight), total_hours (auto-computed from
  start/end minus break), break/grace/half-day-threshold minutes, OT-eligible,
  default flag, active flag. At most one default per org. Case-insensitive
  unique on `(org_id, lower(name))`.
- **Shift Assignments** at Settings → Attendance → Shift Assignments. Admin
  assigns a shift to one or more employees, or to a whole department, for a date
  range (blank to-date = ongoing). Latest `date_from <= today` wins at resolve
  time (no conflict detection in Phase 1).
- **Week-Off Policy** at Settings → Attendance → Week-Off Policy. Org-level only
  in Phase 1. 5-day week = pick 2 off days; 6-day = pick 1.
- **Overnight attribution** is hard-coded to start-date in Phase 1
  (configurable per-org in Phase 2). `attendance_records.attributed_date` mirrors
  the `date` column when a shift is assigned and overnight clock-ins map to the
  prior IST date.
- **`clockIn`** writes `shift_id` + `attributed_date` when an active assignment
  exists; otherwise behaves as before (today IST).
- **Auto-clockout cron** prefers the row's assigned shift hours; falls back to
  `organizations.settings.attendance.standard_workday_hours`.
- **`WorkingHoursCard`** moved from `/dashboard/attendance` to
  `Settings → Attendance` (Phase 1 consolidation per PRD §8).

**Phase 1 gotchas:**
- Migrations 029–032 are idempotent and applied via Supabase MCP. Migration 028
  number was taken by the orphan `assistant_insights` (Phase 5 revert); we
  start at 029.
- The original `UNIQUE (org_id, employee_id, date)` constraint on
  `attendance_records` is preserved. Overnight shifts uphold uniqueness because
  `date = attributed_date = shift start date`.
- `clockOut` still matches by **today's IST date**. Clocking out next morning
  for an overnight shift is a Phase 2 follow-up (the lookup must widen to
  `attributed_date = yesterday`).
- All Phase 1 mutations are **admin-only**. Manager-scoped assignment lands in
  Phase 2 with the roster grid.
- The "Settings → Attendance" CollapsibleSection only renders when
  `attendanceEnabled && isAdmin`. Non-admins see no shift configuration UI.
- `bootstrapDefaultShiftIfMissing()` runs inside `listShifts` and seeds a
  "General" shift from the org's existing `standard_workday_hours`. Safe to
  call repeatedly — only inserts when zero shifts exist.
- Shift master and week-off-policy RLS policies use the Clerk-JWT pattern
  (`auth.jwt() ->> 'org_id'` + `org_role IN ('org:owner','org:admin')`),
  matching `009_jambahire_rls.sql` and `018_payroll_schema_capture.sql`.
  Service-role bypasses today (CLAUDE.md gotcha #5).

### Phase 2 — Roster + Overtime + Week-off overrides (PRD 01, shipped 2026-06-08)

- **Weekly roster grid** at `/dashboard/attendance` → Roster tab. Drag-shift-into-cell using @dnd-kit (reuses JambaHire pipeline pattern). Manager+ visible; admins see all employees, managers see only own department (via `departments.head_id`).
- **`shift_assignments.type ∈ {fixed, rotational}`** (migration 037). Rotational chips render as tentative (lighter colour + `?`). Drag-to-fix or `setAssignmentType(id, "fixed")` promotes.
- **`getRosterGrid({ from, to })`** returns `{ days, rows, shifts }`. Each `RosterCell` has `assignment_id`, `shift_id`, `shift_name`, `type`.
- **`assignShiftToCell({ employee_id, shift_id, date })`** writes a single-day assignment (`date_from = date_to = date`). Manager-scope enforced via `getManagerScopedEmployeeIds(orgId, managerId)`.
- **Conflict detection** is SOFT — `detectAssignmentConflicts` returns a `Conflict[]` for `double_assigned / week_off / inactive_shift`, surfaced as `toast.warning`. Server does NOT block; admin/manager can override.
- **Overtime**: new `ot_records` table (migration 038), new `'overtime'` category on `payroll_line_items` (migration 039).
- **OT master toggle** at `organizations.settings.attendance.overtime.enabled` (default `false`). Gates: `computeAndRecordOvertime`, `pushOvertimeToPayroll`, Overtime tab visibility, Compute + Push buttons. Approve/Reject still work when disabled (drain pending queue).
- **OT compute**: per-day = `worked_minutes - shift_total_minutes` (positive only). Weekly = `total_worked_minutes - threshold_hours × 60`. Uses `attendance_records.shift_id → shifts.total_hours` from Phase 1.
- **OT approval flow**: `pending → approved | rejected → pushed` after admin clicks "Push to payroll". `payroll_line_item_id` back-pointer on `ot_records` is the idempotency guard.
- **`pushOvertimeToPayroll(month)`**: hourly rate = `gross_monthly / (working_days × shift.total_hours)`. Amount (₹) = `OT minutes / 60 × hourly rate × multiplier`. Inserts `payroll_line_items` row (category `'overtime'`, taxable=true), then calls `recomputeEntryFromLineItems(entryId)` for TDS reroll. (Helper extracted into `src/lib/payroll/recompute-entry.ts` so both `payroll.ts` and `overtime.ts` import it.)
- **Per-employee week-off override** (migration 040, `employee_week_off_override` table, UNIQUE on employee_id). Override fully REPLACES org policy for that employee (not a merge).
- **Per-department week-off override** (migration `100`, 2026-07-04, `department_week_off_override` table, UNIQUE on department_id; mirrors the employee table incl. `alt_saturday_rule`). **Precedence: employee override > department override > org policy** via `resolveEffectiveWeekOff(policy, deptOverride?, empOverride?)` in `src/lib/attendance/week-off.ts`. Both overrides are now actually consumed: the roster conflict check resolves each employee's effective week-off — `/dashboard/attendance/page.tsx` builds a `weekOffByEmployee` map (loads `listAllWeekOffOverrides` + `listAllDepartmentWeekOffOverrides`, resolves per employee via `department_id`) → `AttendanceClient` → `RosterGrid` (was previously ignoring even the employee override). Settings UI: one "Week-off overrides" card (`week-off-override-list.tsx`) with an Employee/Department scope toggle in the dialog + separate By-department / By-employee sub-lists. Actions `get/upsert/delete/listAllDepartmentWeekOffOverride(s)` in `src/actions/week-off.ts`.
- **`isWeekOff(date, policy, override?)`** v2 — back-compatible third arg; uses override if given, else policy.
- **Alternate-Saturday support** (migration 041, `week_off_policy.alt_saturday_rule TEXT CHECK IN ('none', 'odd_off', 'even_off')`). `odd_off` = 1st + 3rd Saturdays off; `even_off` = 2nd + 4th. Saturday only; doesn't affect other days. **Migration 099 (2026-07-04) adds the same `alt_saturday_rule` column to `employee_week_off_override`** — migration 041 only added it to `week_off_policy`, but `upsertEmployeeWeekOffOverride` + the override read paths (`src/actions/week-off.ts`) always wrote/selected it, so *every* add/read of a per-employee override failed with Postgres `42703` until 099. A per-employee override fully replaces the org policy, so it carries its own alt-Saturday rule.
- **`isAltSaturdayOff(date, rule)`** — pure helper. nth-Saturday-of-month via `Math.floor((dom - 1) / 7) + 1`.

**Phase 2 gotchas:**
- Manager scope = `departments.head_id` model — NO `employees.manager_id` column added.
- Roster grid is **weekly only** in Phase 2. Monthly view is Phase 3.
- Cell-to-cell drag NOT supported — only palette → cell.
- Reprocessing a payroll run does NOT pull in NEW OT after process — push OT BEFORE running payroll, or run payroll, then push, which triggers `recomputeEntryFromLineItems`.
- `payroll_line_items.category` Zod schema in `addPayrollLineItem` deliberately does NOT include `'overtime'` — admins cannot manually create OT line items via the regular UI. Only `pushOvertimeToPayroll` produces them.
- `LineItemCategory` TS type in `src/lib/payroll/line-items.ts` was bumped to include `'overtime'` (was stale after migration 039).
- `DEFAULT_OT_SETTINGS` was originally exported from a `"use server"` file (`src/actions/overtime.ts`) — Next.js rejects non-async exports from "use server" files. Extracted to `src/lib/attendance/overtime-types.ts`.
- Override precedence: `override ?? policy` — override fully replaces, no field-by-field merge. If override has empty `off_days`, employee has zero off days that week.
- `weekly` threshold mode in `computeAndRecordOvertime` treats the entire `from..to` range as a single bucket per employee — caller is expected to pass a 7-day Mon-Sun window. Multi-week ranges in a single call don't ISO-week-group; that's Phase 2.x polish.
- Bulk-approve of mixed-status records: `approveOvertime` skips records not in `pending` or `rejected` status. Only counts those it actually updated.
- Conflict-detection helper only inspects the CURRENT week's assignments from `initial.rows` — long-range assignments spanning week boundaries won't surface in the roster client warn (server-side `assignShiftToCell` is still authoritative).
- `OvertimeSettings` and `DEFAULT_OT_SETTINGS` live in `src/lib/attendance/overtime-types.ts`, not in `src/actions/overtime.ts`. Import accordingly from client components.

## Clock-in / clock-out reminders (2026-10-15, branch `feat/attendance-reminders`)

Per-org reminders: people who haven't clocked in by a set time, and people still clocked in at the end of the day. Email (JambaHR-branded, `attendance-reminder.tsx`, from `noreply@`) + in-app (web bell item; mobile feed + push via a `notifications` row of type `attendance_reminder`).

- **Settings** at `organizations.settings.attendance.reminders` (`enabled`, `clock_in_enabled/time`, `clock_out_enabled/time`, `email`, `in_app`, `excluded_employee_ids`), edited in Settings → Attendance → **Clock-in & clock-out reminders** (`attendance-reminders-card.tsx`, self-loading). Off by default; defaults 10:15 / 19:30 IST, 5-minute steps.
- **Rules** (pure, `@jambahr/shared/attendance/reminders`): clock-in → working day for them (effective week-off + non-optional holidays via `loadNonWorkingDates`), no approved leave covering today (full OR half), not excluded, no clock-in yet. Clock-out → still clocked in (open session), any day. In `web_app` timekeeping a device badge is not a clock-in, so badged-but-not-clocked-in staff ARE reminded.
- **Job**: `/api/cron/attendance-reminders` (POST/GET, Bearer `ATTENDANCE_REMINDERS_SECRET` or `CRON_SECRET`) → `runAttendanceReminders` (`src/lib/attendance/reminders-dispatch.ts`, plain module — gotcha #85). Fires from the configured time for 60 minutes (catch-up after an outage), never later. Each (employee, IST date, kind) is **claimed in `attendance_reminder_log` before sending** (upsert ON CONFLICT DO NOTHING RETURNING) → never twice. A failed week-off/leave/attendance read skips that org (never "spam everyone").
- **Scheduled by Supabase pg_cron, NOT vercel.json**: chosen when the project was on Vercel Hobby, whose crons run once a day, anywhere in the hour (the team is on Pro as of 2026-12-27). pg_cron + pg_net POST the endpoint every 5 minutes; the secret lives in Supabase Vault (`attendance_reminders_secret`). If reminders stop, check `cron.job_run_details` and `net._http_response`, not Vercel.
- **Web bell**: `getMyAttendanceReminder()` (in `src/actions/attendance-reminders.ts`) runs in the dashboard layout; `activeReminderFor` shows the item from the reminder time until they act (no 60-min limit). Fails to `null`, never blocks a page.
- **Migration 125** (applied live 2026-10-15): `attendance_reminder_log` + `'attendance_reminder'` added to `notifications_type_check`.
- **Gotcha:** `notifications.type` has a CHECK list (105 → 106 → 111 → 125). A new notification type MUST be added there, and supabase-js returns the violation as `{ error }` rather than throwing — an unchecked insert drops every row silently.

## Web-only timekeeping mode ("devices record presence") — 2026-09-30

For orgs that timekeep on the web (first: Medialoop). Plan: `docs/planning/2026-09-30-web-timekeeping-mode.md`.

- **Setting:** `organizations.settings.attendance.timekeeping_source` = `all` (default — every punch source pooled, first punch = clock-in) | `web_app`, plus `timekeeping_source_from` (IST date; earlier days keep pooled behaviour). Settings → Attendance → **Clock-in/out source** card; `updateTimekeepingSource` recalculates today on switch. Pure logic: `@jambahr/shared/attendance/timekeeping`.
- **`web_app` mode:** `recomputeAttendanceDay` builds clock-in/out, hours, pairing and lateness from `web` / `mobile` / `manual` punches only; `adms`/`device` (and sourceless legacy) punches only fill the presence columns `device_first_seen_at` / `device_last_seen_at` / `device_first_seen_location_id` / `device_punch_count` (migration **112**; filled in every mode). A device-only day is still recorded with `clock_in_at` NULL → **present, "not clocked in"** (Team Today counts it present; History/Team Today show the chip; report status **P**, counted in daysPresent + `summary.notClockedIn`). The web Clock In guard reads the rollup, so a morning device badge can no longer block it.
- **Deploy order:** migration 112 BEFORE the code — `recomputeAttendanceDay` writes the device columns for every org, so code-before-migration breaks all attendance writes.
- **Multiple sessions per day (web_app mode only):** employees can clock out and back in as often as they like until the day ends. Punches alternate in/out by time order — an odd count = clocked in now (`clock_out_at` NULL), `total_minutes` = sum of closed sessions (breaks excluded), first clock-in stays the arrival (lateness). Pure logic `@jambahr/shared/attendance/sessions` (`deriveWorkSessions`, `autoCloseInstant`); today's sessions via `loadTodaySessions` (`src/lib/attendance/web-sessions.ts`). The midnight auto clock-out closes only the last open session and never before the last clock-in (2 min after it). `all` mode keeps first-in → last-out. Web history shows an "Auto clock-out" chip on `auto_closed` days.
- **Not yet:** per-employee exceptions, a nudge to people who badged but didn't clock in, mobile admin Home presence counts.

## Work from home + work arrangement (shipped 2026-10-01, PR #53 `189ee33`)

WFH is its **own request**, not a leave type. A WFH day is a working day: they still clock in, and lateness applies. Leave means "not working" to reports, lateness, insights and the directory. Plan: `docs/planning/2026-10-01-work-from-home-requests.md`.

- **Migration 113** (applied to live HRme 2026-10-01): `employees.work_arrangement` (`office` default | `hybrid` | `remote`) + `wfh_requests` (one row per DAY; `status` pending/approved/rejected/cancelled; `over_quota`; partial unique `(employee_id, date)` among pending/approved; RLS on, no policies → service role only).
- **Policy** `organizations.settings.attendance.wfh = { enabled, monthly_allowance }` (Settings → Attendance → Work from home, `wfh-policy-card.tsx`).
- **Rules** (pure, `@jambahr/shared/attendance/wfh`):
  - `planWfhRequest`: remote never asks; no past days, though today is allowed; no overlap with pending/approved leave; pending + approved count toward the IST-month allowance, and days beyond it are `over_quota`.
  - `canDecideWfh`: owner/admin always; reporting manager(s) only within the allowance.
  - `reflagOverQuota`: runs on cancel/reject, so a freed slot moves the next pending day back to the manager.
- **Actions** `src/actions/wfh.ts`: `getMyWfh`, `requestWfh`, `cancelWfh`, `listWfhApprovals`, `decideWfh` (a reason is required to not approve), `get/updateWfhPolicy`. Emails go via `wfh-request.tsx`: the request goes to the reporting manager(s), plus admins when over the allowance or no manager is set; the decision goes to the employee.
- **UI:**
  - Leaves page `WfhPanel`: quota, request dialog, my requests, approvals.
  - Remote/Hybrid badge (`components/employees/work-arrangement-badge.tsx`) in Employees (+ "Work arrangement" filter), Directory and Team Today.
  - "WFH" chip on Team Today/History.
  - Report: `ReportDay.wfh`, `summary.wfhDays`, CSV `wfh` column. The status code still reflects hours.
- **Not yet:** mobile request/approvals and mobile badges (phase 3); hybrid fixed days; flagging a remote punch without approval; pending-count badge in the sidebar; server-action tests (the fake Supabase can't do embeds; the pure rules are tested).

## Location-verified clock-in (Settings → Attendance) — shipped 2026-08-12 (D5)

Optional per-org: a **mobile** punch carries a coarse GPS fix, and the server decides — against the org's office geofences — whether it happened at an office or remote, reverse-geocoding remote punches to a locality ("Andheri East, Mumbai"). Off by default; the whole feature is dark until an admin enables it. Plan: `docs/superpowers/plans/2026-08-12-mobile-d5-geo-punch-and-prd-04-05.md`.

**Naming**: user-facing name is *Location-verified clock-in*. Never call it "tracking" in copy — it captures ONE fix at the moment of a punch, not a trail (that's JambaGeo, and a different DPDP posture).

**Settings**: `organizations.settings.attendance.location_punch = { enabled, mode: 'optional'|'required', default_radius_m }`. `required` blocks a punch without coordinates (400 `location_required`) and is a deliberate admin choice — any GPS failure then becomes a can't-clock-in incident.

**Migration 107**: `locations` gains `lat`/`lng`/`geofence_radius_m` (a location with coordinates IS the office geofence — one row serves biometric devices AND mobile); `attendance_punch_events` gains `accuracy_m`, `geo_status` ('office'|'remote'|NULL), `matched_location_id`, `geo_label`.

**Code**: pure resolution in `@jambahr/shared/attendance/geo-punch` (`haversineMeters`, `resolveGeoMatch`, `normalizeLocationPunchSettings`); server orchestration in `src/lib/attendance/location-punch.ts` (plain module, NOT `"use server"` — gotcha #85); `src/lib/geo/reverse-geocode.ts` (Mapbox v5 reverse, `types=neighborhood,locality,place` only — deliberately coarse); admin actions in `src/actions/location-punch.ts`; UI card `settings/location-punch-card.tsx`. Mobile: `src/lib/location.ts` + `components/location-consent-sheet.tsx`.

**Invariants (do NOT relax these):**
- The verdict is **server-resolved**. The client sends coordinates, never a claim.
- **A punch is never lost to location.** Settings unreadable, Mapbox down, permission denied → punch records, label missing. Only `required`-mode-with-no-coords rejects, and it does so before any write.
- **No geofences configured → `geo_status` NULL ("not evaluated"), never 'remote'.** An admin who hasn't pinned an office must not have every employee labelled off-site.
- Offline punches **freeze coordinates at tap time** into the queue entry, so a replay carries where the punch happened, not where the phone reconnected. A 23505 replay does NOT overwrite the stored verdict.
- Accuracy widens the fence by `min(accuracyM, 100)` m — capped so a garbage fix can't fake an office match.

## Employee reports (2026-12-07, branch `claude/focused-thompson-l6sc9z`)

Per-employee report for admins (Medialoop asked for "everything about each employee"). Attendance → **Reports** → **Employee report** card: pick an employee or **All employees** + the tab's period (≤92 days) → **Download PDF** / **Download CSV**.

- **Contents:** profile (code, designation, department, joining date, arrangement, managers, contact), summary tiles (present, absent, leave days, WFH, late arrivals, average clock-in, total hours, auto clock-outs), leave balances for the calendar year of the period's end (approved requests + `leave_adjustments` ledger, same rule as every balance card), leave requests in the period (all statuses), late arrivals (+ excused) and `late_penalty_events`, WFH requests, day-by-day attendance. **Never salary, PAN or Aadhaar.**
- **Code:** pure assembly + sectioned CSV in `src/lib/reports/employee-report.ts`; fetch in `fetch-employee-report.ts` (reuses `fetchAttendanceReportData`, which gained an `employeeIds` filter, so both reports always agree); PDF `employee-report-pdf.tsx` (portrait, one employee per page); routes `GET /api/reports/employee/{pdf,csv}?employeeId=<uuid|all>&from&to` via `employee-report-request.ts` — **owner/admin only**, org-scoped, an employee outside the org → 404. All plain modules (gotcha #85).
- **"All employees" PDF = a ZIP of one PDF per person** (2026-12-08). Files are named `<Name> - <Employee ID> - <from> to <to>.pdf` (ID left out when blank; repeats get " (2)"), the ZIP `Employee reports - <Org> - <from> to <to>.zip`. Naming helpers (`employeeReportFileName`, `uniqueFileNames`, `attachmentHeader` with an RFC 5987 UTF-8 name) live in `employee-report-request.ts`. The ZIP comes from `src/lib/reports/zip.ts`, a dependency-free STORE writer (PDFs are already compressed; UTF-8 name flag; IST timestamps); `tests/reports/zip-reader.ts` re-reads it in tests. The "All employees" CSV stays one file. Single-employee PDF/CSV use the same name format.
- `/dashboard/attendance?tab=<my|team|team-today|roster|overtime|daily|reports|late>` now opens that tab (assistant links had been landing on the default tab).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#40** **Attendance `auto_close` source value**: `attendance_records_source_check` originally only allowed `'web'` and `'device'`. The auto-clockout cron writes `'auto_close'` — drop and recreate the constraint to include it before the cron runs (see commit `6168d2c`).
- **#41** **Attendance `auto_closed` column**: Add via `ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS auto_closed BOOLEAN NOT NULL DEFAULT FALSE` before deploying the auto-clockout cron. Used by the cron to mark system-closed shifts; UI badge not yet implemented.
- **#42** **Attendance auto-clockout timestamp policy**: `clock_out_at = min(clock_in_at + standard_workday_hours, end_of_clock_in_date_IST)`. Hours come from `organizations.settings.attendance.standard_workday_hours` (default 8). Total minutes recomputed accordingly. Does NOT use 23:59 wall-clock unless that is sooner than clock_in + N hours.
- **#43** **Attendance settings JSONB path**: Working hours live at `organizations.settings.attendance.standard_workday_hours`. Read via `getAttendanceSettings()` (any authed user — used by cron and UI). Write via `updateAttendanceSettings({ standardWorkdayHours })` — admin-only, validates 1–16, rounds to one decimal.
