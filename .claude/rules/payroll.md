---
paths:
  - "apps/web/src/actions/{payroll,payslip,penny-drop,disbursement,razorpayx,employee-bank}*"
  - "apps/web/src/lib/payroll/**"
  - "apps/web/src/lib/{ctc,razorpayx}.ts"
  - "apps/web/src/components/payroll/**"
  - "apps/web/src/components/settings/payroll/**"
  - "apps/web/src/app/api/payroll/**"
  - "apps/web/src/app/dashboard/payroll/**"
  - "packages/shared/src/payroll/**"
  - "apps/web/tests/payroll/**"
---

# Payroll

Read `docs/agents/payroll.md` before editing this code.

- Use `requirePayrollManager`, never `isAdmin(`, in payroll actions and routes.
- Processed and paid runs are immutable. Corrections go into a later month.
- Rules are chosen by pay month, never by processing date.
- Every payroll change writes to `payroll_audit_log`; a failed audit write is an error.
