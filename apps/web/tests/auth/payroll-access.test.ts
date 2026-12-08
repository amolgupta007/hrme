import { describe, it, expect } from "vitest";
import {
  effectivePayrollAccess,
  canManagePayroll,
  canViewPayroll,
  isPayrollAdminOnly,
  blocksSelfPayEdit,
} from "@jambahr/shared/auth/payroll-access";

describe("effectivePayrollAccess", () => {
  const rows: [any, any, boolean, any][] = [
    ["owner", null, true, "manage"],
    ["admin", null, true, "manage"],
    ["admin", "view", true, "manage"],
    ["manager", null, true, null],
    ["employee", "manage", true, "manage"],
    ["manager", "manage", true, "manage"],
    ["employee", "view", true, "view"],
    ["employee", undefined, true, null],
    ["owner", null, false, null],
    ["employee", "manage", false, null],
  ];
  it.each(rows)("%s / %s / feature=%s -> %s", (role, grant, hasPayrollFeature, expected) => {
    expect(effectivePayrollAccess({ role, grant, hasPayrollFeature })).toBe(expected);
  });
});

describe("predicates", () => {
  it("manage/view", () => {
    expect(canManagePayroll("view")).toBe(false);
    expect(canManagePayroll("manage")).toBe(true);
    expect(canManagePayroll(null)).toBe(false);
    expect(canViewPayroll("view")).toBe(true);
    expect(canViewPayroll("manage")).toBe(true);
    expect(canViewPayroll(null)).toBe(false);
  });
  it("isPayrollAdminOnly", () => {
    expect(isPayrollAdminOnly({ role: "admin", access: "manage" })).toBe(false);
    expect(isPayrollAdminOnly({ role: "employee", access: "manage" })).toBe(true);
    expect(isPayrollAdminOnly({ role: "employee", access: "view" })).toBe(false);
  });
  it("blocksSelfPayEdit", () => {
    const base = { role: "employee" as const, access: "manage" as const, actorEmployeeId: "e1", targetEmployeeId: "e1" };
    expect(blocksSelfPayEdit(base)).toBe(true);
    expect(blocksSelfPayEdit({ ...base, targetEmployeeId: "e2" })).toBe(false);
    expect(blocksSelfPayEdit({ ...base, role: "admin" })).toBe(false);
    expect(blocksSelfPayEdit({ ...base, actorEmployeeId: null })).toBe(false);
  });
});
