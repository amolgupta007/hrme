-- 128: allow 'payroll_access' as a payroll_audit_log entity.
-- Granting / revoking Payroll Admin access (setPayrollAccess) writes an audit
-- row with entity 'payroll_access'; the existing CHECK rejects unknown entities.
-- Idempotent. APPLY BEFORE DEPLOYING THE CODE that writes these rows.
ALTER TABLE payroll_audit_log DROP CONSTRAINT IF EXISTS payroll_audit_log_entity_check;
ALTER TABLE payroll_audit_log ADD CONSTRAINT payroll_audit_log_entity_check CHECK (entity IN (
  'settings','component','rule','salary_revision','salary_component_value',
  'run','entry','line_item','employee_payroll_exclusion','payroll_access'
));
