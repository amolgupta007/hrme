# Restore the database and files

How to recover JambaHR data, and how to rehearse it. **Status: never rehearsed.** Record each drill in the table at the end.

Checked 2026-12-27: database 68 MB; `documents` bucket 104 files (3 MB, private); `avatars` 24; `social-media-images` 40.

## What is and is not backed up

| Data | Backed up? |
|---|---|
| Postgres (employees, attendance, payroll, leaves…) | Yes. Supabase Pro keeps 7 daily backups, so up to a day of punches can be lost |
| Files in Supabase Storage (offer letters, signed PDFs, avatars) | **No.** Backups hold only their database rows. A deleted file is gone |
| Clerk users | Not by us. Clerk is the source; `employees.clerk_user_id` links to it |
| Vercel environment variables, including `RAZORPAYX_CRED_ENCRYPTION_KEY` | **Not in any backup.** Without that key, saved payout credentials cannot be decrypted |

Two decisions for the owner:

- Point-in-time recovery (a paid Supabase add-on) cuts possible loss from a day to about two minutes.
- Storage needs its own scheduled copy. Until then, treat the `documents` bucket as unrecoverable.

## Which route to take

- **Some rows deleted or damaged:** restore to a *new* project, then copy only those rows back. Never roll production back for this.
- **Whole database unusable:** restore in place. The site is down meanwhile and everything after the backup is lost.
- **Bad migration:** prefer a forward fix. See `docs/agents/database.md`.

## Drill: restore to a new project

Costs money while the project exists, and the copy holds **real personal and salary data**. Only the owner runs it. Delete it the same day.

1. In production, save the output of the check query below, with the time.
2. **Check for outgoing jobs first.** This restore also copies `pg_net`, cron jobs and database webhooks, and they start by themselves.
   Run `select * from pg_trigger where not tgisinternal and tgfoid::regproc::text ilike '%http%';` and, if `pg_cron` is installed, `select * from cron.job;`.
   If either returns rows, stop and use a logical restore with the Supabase CLI instead.
3. Supabase → Database → Backups → **Restore to a New Project**. Pick yesterday's backup. Note the start time.
4. When it is ready, note the end time and run the check query there. Counts should be at or just below production.
5. Spot-check one company: an employee, last month's attendance, one paid payslip.
6. Do **not** point the live site, Vercel cron jobs, Razorpay or Resend at the copy.
7. Delete the new project. Fill in the drill log.

```sql
select 'organizations' t, count(*) n, max(created_at) latest from organizations
union all select 'employees', count(*), max(created_at) from employees
union all select 'attendance_records', count(*), max(created_at) from attendance_records
union all select 'leave_requests', count(*), max(created_at) from leave_requests
union all select 'payroll_runs', count(*), max(created_at) from payroll_runs
union all select 'payroll_entries', count(*), max(created_at) from payroll_entries
union all select 'storage files', count(*), max(created_at) from storage.objects;
```

## Real incident: restore in place

1. Tell customers clocking in is paused. Note the time.
2. Export what the backup will not have: today's `attendance_punch_events`, `attendance_records`, `leave_requests`.
3. Supabase → Database → Backups → choose the last good backup → Restore. The project is offline until it finishes.
4. Run the check query, then re-apply any migration newer than the backup, in number order.
5. Put back the exported rows after checking them.
6. Test sign-in, clock-in, a payslip and a document download before telling customers it is over.

## Drill log

| Date | Who | Backup used | Time to restore | Data lost | Problems |
|---|---|---|---|---|---|
| | | | | | |

Sources: [Supabase backups](https://supabase.com/docs/guides/platform/backups), [restore to a new project](https://supabase.com/docs/guides/platform/clone-project).
