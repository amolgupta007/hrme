import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { canViewPayslip } from "@/lib/payroll/payslip-data";

const WEB_ROOT = resolve(__dirname, "../..");

function routeFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...routeFiles(p));
    else if (name === "route.ts") out.push(p);
  }
  return out;
}

describe("payroll admin integrity", () => {
  const files = [
    "src/actions/payroll.ts",
    "src/actions/payroll-config.ts",
    "src/actions/payroll-salary.ts",
    "src/actions/payslip-settings.ts",
    "src/actions/payslips.ts",
    "src/actions/employee-bank-accounts.ts",
    "src/actions/penny-drop.ts",
    ...routeFiles(join(WEB_ROOT, "src/app/api/payroll")).map((p) => p.slice(WEB_ROOT.length + 1)),
  ];

  it("finds the payroll API routes", () => {
    expect(files.some((f) => f.includes("src/app/api/payroll/"))).toBe(true);
  });

  it.each(files)("%s has no isAdmin( guard", (f) => {
    const src = readFileSync(join(WEB_ROOT, f), "utf8");
    expect(src.includes("isAdmin(")).toBe(false);
  });

  it("an employee never sees their own draft slip", () => {
    expect(canViewPayslip({ canViewAll: false, employeeId: "a" }, { employeeId: "a", runStatus: "draft" })).toBe(false);
    expect(canViewPayslip({ canViewAll: false, employeeId: "a" }, { employeeId: "a", runStatus: "paid" })).toBe(true);
    expect(canViewPayslip({ canViewAll: true, employeeId: null }, { employeeId: "a", runStatus: "draft" })).toBe(true);
  });
});
