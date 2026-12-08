-- Payroll Admin grant (Payroll Admin Phase 1).
-- employees.payroll_access is a per-person payroll grant that sits BESIDE
-- `role` (it does not change UserRole). NULL = no grant. Owner/admin always
-- have payroll manage access and ignore this column. 'view' is reserved for
-- Phase 2 and must be treated as no write access. Every grant/revoke is
-- recorded in payroll_audit_log by the action layer.
-- Apply BEFORE deploying the code (getCurrentUser selects the column).
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS payroll_access TEXT
    CHECK (payroll_access IN ('manage','view')),
  ADD COLUMN IF NOT EXISTS payroll_access_granted_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payroll_access_granted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_employees_payroll_access
  ON employees(org_id) WHERE payroll_access IS NOT NULL;
