import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { payrollTabs } from "@/lib/payroll/client-tabs";

// PayrollClient is too heavy to render in a unit test; its tab list comes from this pure function.
function TabBar({ canManagePayroll }: { canManagePayroll: boolean }) {
  return (
    <nav>
      {payrollTabs(canManagePayroll).map((t) => (
        <button key={t}>{t}</button>
      ))}
    </nav>
  );
}

describe("payroll tabs", () => {
  it("managers see Settings", () => {
    expect(payrollTabs(true)).toEqual([
      "Salary Structures", "Payroll Runs", "Settings", "My Payslips", "My Compensation",
    ]);
    expect(renderToStaticMarkup(<TabBar canManagePayroll />)).toContain("Settings");
  });
  it("non-managers see only My Compensation and My Payslips", () => {
    expect(payrollTabs(false)).toEqual(["My Compensation", "My Payslips"]);
    expect(renderToStaticMarkup(<TabBar canManagePayroll={false} />)).not.toContain("Settings");
  });
});
