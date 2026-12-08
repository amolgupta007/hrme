# Changelog: Payroll Admin (8 Dec 2026)

Owners/admins can grant an accountant or payroll person full payroll access without making them an admin. Spec `docs/prds/payroll-admin-role.md`; plan `docs/superpowers/plans/2026-12-07-payroll-admin-phase1.md`.

| PR | Commits | Migration | Verified |
|---|---|---|---|
| not yet opened | `97c5c52`..`8ee88e5` + docs commit | 127, 128 (both applied to live HRme 2026-12-08) | unit/integration tests, lint, build; manual run-through pending on the Vercel preview |

## What shipped
- `employees.payroll_access` (`manage`/`view`, nullable); pure rules, `requirePayrollManager` guard in `src/lib/auth/require-payroll.ts`.
- Runs, entries, structures, settings, line items, payslips and bank accounts accept Payroll Admins. `canViewPayslip` viewer field renamed `canViewAll`.
- Grant UI: Payroll → Settings → "Payroll Admins" card, and a "Payroll access" select in the employee edit dialog.
- Self-pay guard; integrity test forbids `isAdmin(` in payroll action files and payroll API routes.
- Audit rows: entity `payroll_access`, action `update`, field `payroll_access`, reason `granted|revoked`. Migration 128 widens the entity CHECK. A failed audit write rolls the grant back; updates are conditional on the previous value.
- Help article `payroll_admin_access` (run `npm run embed:help` after deploy).

## Not in Phase 1
RazorpayX / Pay Now / disbursement, OT push and contractor pay stay owner/admin (Phase 2). Payroll Admins mark runs paid manually, except in RazorpayX orgs, where only an owner/admin can (server-enforced). Payroll Admins also cannot waive their own late flag. No payroll emails or dashboard card.

## Open
Manual signed-in run-through was not possible in the build container; pending on the Vercel preview.
