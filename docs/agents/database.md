# Database and migrations

> Covers: schema, migration order, multi-tenancy, SQL traps. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Database Schema (Supabase Postgres)

All tables have `org_id` (FK → organizations) for multi-tenant RLS isolation.

| Table | Key columns |
|-------|-------------|
| `organizations` | clerk_org_id, plan, stripe_customer_id (reused for Razorpay), max_employees, settings (JSONB) |
| `employees` | first_name, last_name, email, role, department_id, status, employment_type, clerk_user_id |
| `departments` | name, head_id (FK → employees) |
| `leave_policies` | type (paid/sick/casual/unpaid/etc), days_per_year, carry_forward |
| `leave_balances` | total_days, used_days, carried_forward_days |
| `leave_requests` | start_date, end_date, days, status (pending/approved/rejected/cancelled) |
| `documents` | category, file_url, is_company_wide, requires_acknowledgment |
| `document_acknowledgments` | document_id, employee_id, acknowledged_at |
| `review_cycles` | status (draft/active/completed), start_date, end_date |
| `reviews` | self_rating, manager_rating, goals (JSONB), objectives_id, status |
| `training_courses` | category (ethics/compliance/safety/skills/onboarding/custom), is_mandatory, due_date |
| `training_enrollments` | status (assigned/in_progress/completed/overdue), progress_percent |
| `holidays` | date, is_optional |
| `objectives` | employee_id, manager_id, period_type, period_label, status (draft/submitted/approved/rejected), items (JSONB) |
| `announcements` | title, body, category (general/policy/event/urgent), is_pinned, created_by |
| `salary_structures` | employee_id, ctc, basic_monthly, hra_monthly, special_allowance_monthly, gross_monthly, net_monthly, state, is_metro, include_hra, effective_from, **tax_regime** ('new'\|'old'), **additional_deductions_annual** (old-regime catch-all for 80C/80D/24), **computed_at** |
| `payroll_runs` | month (YYYY-MM), status (draft/processed/paid), working_days, processed_at, paid_at, **paid_by** (FK → employees) |
| `payroll_entries` | gross_salary, employee_pf, professional_tax, tds, lop_days, lop_deduction, bonus, net_pay, **annual_taxable_income** (P-002 FY snapshot), **months_in_fy** (P-002), **edited_by / edited_at / previous_net_pay** (audit trail) |
| `jobs` | title, employment_type, location_type, salary_min/max, status (draft/active/paused/closed), custom_questions (JSONB), **hiring_manager_id** (FK → employees, drives M5 manager-scoped permissions) |
| `candidates` | name, email, phone, resume_url, linkedin_url, source, tags (JSONB) |
| `applications` | job_id, candidate_id, stage (applied/screening/**shortlisted**/interview_1/interview_2/final_round/offer/hired/rejected), rejection_reason, **loi_status** (pending/accepted/declined/expired), loi_token (UNIQUE partial index), loi_sent_at, loi_responded_at, loi_expires_at |
| `interview_schedules` | application_id, interviewer_id, scheduled_at, interview_type (video/phone/in_person), status |
| `interview_feedback` | schedule_id, interviewer_id, technical/communication/culture_fit/overall rating, recommendation; unique(schedule_id, interviewer_id) |
| `offers` | application_id, ctc, joining_date, status (draft/sent/accepted/declined/expired/**revoked**), offer_token (unique UUID) |
| `candidate_stage_transitions` | application_id, from_stage, to_stage, direction (forward/backward/reject/undo/initial), actor_id, actor_type (admin/manager/system/candidate), comment, side_effects_status (JSONB per-action), undone_at, created_at — full audit log for every pipeline move |
| `grievances` | employee_id (null if anonymous), type, severity (low/medium/high/urgent), is_anonymous, tracking_token (unique), status (open/in_review/resolved/closed) |
| `attendance_records` | employee_id, date, clock_in_at, clock_out_at, total_minutes, source (`web`/`device`/`auto_close`), auto_closed (bool), ip_address, device_id |

### Tables added post-initial-migration (via SQL Editor — NOT in 001_initial_schema.sql)
`objectives`, `announcements`, `document_acknowledgments`, `jobs`, `candidates`, `applications`, `interview_schedules`, `interview_feedback`, `offers`, `grievances`, `attendance_records`, `feedback_reports`, **`candidate_stage_transitions`** (migration `013`, M2). The payroll tables (`salary_structures`, `payroll_runs`, `payroll_entries`) were originally created via SQL Editor but are now captured in migration `018` (schema + RLS) and extended by `019` (audit columns), `020` (tax regime), `021` (FY snapshot).
Also: `reviews.objectives_id` added via ALTER TABLE; `attendance_records.auto_closed` (BOOLEAN, default false) and `'auto_close'` value in `attendance_records_source_check` were added 2026-05-08 to support the auto-clockout cron.

**Pipeline overhaul migrations (M1–M5, shipped 2026-05-17)** — run in order:
- `012_application_stage_add_shortlisted.sql` — adds `shortlisted` to applications.stage CHECK
- `013_candidate_stage_transitions.sql` — full audit table + RLS
- `scripts/backfill-stage-transitions.sql` — one-shot, seeds `initial` row per existing application
- `014_application_loi_columns.sql` — `loi_*` columns on applications
- `015_jobs_hiring_manager.sql` — `hiring_manager_id` FK on jobs
- `017_offers_revoked_status.sql` — adds `'revoked'` to offers.status CHECK
(`016` was reserved for screener_id columns but deferred — see plan doc.)

**Payroll audit migrations (waves 1–6, shipped 2026-05-17)** — run in order:
- `018_payroll_schema_capture.sql` — first checked-in DDL for the 3 payroll tables (idempotent), RLS enabled, 4 missing indexes added, admin-CRUD + employee-self-read policies
- `019_payroll_audit_columns.sql` — `payroll_runs.paid_by`, `payroll_entries.{edited_by, edited_at, previous_net_pay}`, `salary_structures.computed_at`
- `020_tax_regime.sql` — `salary_structures.tax_regime` ('new'\|'old' CHECK, default 'new') + `additional_deductions_annual` (numeric, default 0)
- `021_payroll_entry_fy_snapshot.sql` — `payroll_entries.annual_taxable_income` + `months_in_fy` (both nullable; for mid-FY joiner TDS projection)

See `PAYROLL_AUDIT.md` for the per-finding closure log and `docs/payroll-overhaul.md` for the operator-facing summary.

### Multi-tenancy
- RLS enabled on ALL tables; admin Supabase client (`SUPABASE_SERVICE_ROLE_KEY`) bypasses RLS — used in all server actions
- `stripe_customer_id` / `stripe_subscription_id` columns reused for Razorpay (no schema change)

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#1** **pgvector**: Removed from migration — not available on free Supabase tier.
- **#4** **Supabase CLI on Windows**: Use Supabase Dashboard SQL Editor for all migrations.
- **#5** **RLS bypass**: Server actions use admin Supabase client (service role key). Intentional — Clerk JWT → Supabase RLS not configured.
- **#6** **New tables not in migration**: All post-initial tables (objectives, announcements, document_acknowledgments, payroll tables, JambaHire tables, grievances) must be created via SQL Editor.
- **#7** **Supabase trigger function**: `update_updated_at_column()` must be created separately before triggers (SQL Editor splits on semicolons).
- **#12** **Supabase JSONB via SQL Editor**: Use `jsonb_build_array(jsonb_build_object(...))` — don't paste JSON string literals (causes `0x0d` carriage return parse errors).
