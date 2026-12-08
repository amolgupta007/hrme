import type { UserRole } from "../types";

export type PayrollGrant = "manage" | "view";
export type PayrollAccess = "manage" | "view" | null;

const isOwnerOrAdmin = (role: UserRole) => role === "owner" || role === "admin";

/** Effective payroll access. Owner/admin always manage; others via grant. Requires the payroll plan feature. */
export function effectivePayrollAccess(input: {
  role: UserRole;
  grant: PayrollGrant | null | undefined;
  hasPayrollFeature: boolean;
}): PayrollAccess {
  if (!input.hasPayrollFeature) return null;
  if (isOwnerOrAdmin(input.role)) return "manage";
  if (input.grant === "manage" || input.grant === "view") return input.grant;
  return null;
}

export function canManagePayroll(access: PayrollAccess): boolean {
  return access === "manage";
}

export function canViewPayroll(access: PayrollAccess): boolean {
  return access === "manage" || access === "view";
}

/** Manage access via a grant (a Payroll Admin), not via owner/admin role. */
export function isPayrollAdminOnly(input: { role: UserRole; access: PayrollAccess }): boolean {
  return input.access === "manage" && !isOwnerOrAdmin(input.role);
}

/** A Payroll Admin may not edit their own pay. */
export function blocksSelfPayEdit(input: {
  role: UserRole;
  access: PayrollAccess;
  actorEmployeeId: string | null;
  targetEmployeeId: string;
}): boolean {
  return (
    isPayrollAdminOnly(input) &&
    input.actorEmployeeId !== null &&
    input.actorEmployeeId === input.targetEmployeeId
  );
}
