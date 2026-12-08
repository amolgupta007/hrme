// Tab list for the Payroll page. Plain module (testable without rendering the client).
export function payrollTabs(canManagePayroll: boolean): string[] {
  return canManagePayroll
    ? ["Salary Structures", "Payroll Runs", "Settings", "My Payslips", "My Compensation"]
    : ["My Compensation", "My Payslips"];
}
