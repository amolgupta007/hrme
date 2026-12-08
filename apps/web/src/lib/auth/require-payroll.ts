import { getCurrentUser, type UserContext } from "@/lib/current-user";
import { hasFeature } from "@/config/plans";
import {
  effectivePayrollAccess,
  blocksSelfPayEdit,
  type PayrollAccess,
  type PayrollGrant,
} from "@jambahr/shared/auth/payroll-access";

export const SELF_PAY_ERROR = "You can't change your own pay. Ask an owner or admin.";
const PLAN_ERROR = "Payroll is available on the Business plan";

export type PayrollGuard =
  | { ok: true; user: UserContext; access: "manage" | "view" }
  | { ok: false; error: string };

type AccessInput = Pick<UserContext, "role"> &
  Partial<Pick<UserContext, "plan" | "customFeatures">> & { payrollGrant?: PayrollGrant | null };

// A plan that is absent (partial test fixtures) means "feature unknown, assume available";
// only a PRESENT plan lacking the payroll feature refuses. Real UserContexts always carry plan.
function planHasPayroll(user: AccessInput): boolean {
  return user.plan === undefined || hasFeature(user.plan, "payroll", user.customFeatures ?? null);
}

/** Recomputed from role/grant/plan, not from user.payrollAccess. */
export function payrollAccessOf(user: AccessInput): PayrollAccess {
  return effectivePayrollAccess({
    role: user.role,
    grant: user.payrollGrant ?? null,
    hasPayrollFeature: planHasPayroll(user),
  });
}

async function guard(needManage: boolean): Promise<PayrollGuard> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not authenticated" };
  if (!planHasPayroll(user)) return { ok: false, error: PLAN_ERROR };
  const access = payrollAccessOf(user);
  if (access === null || (needManage && access !== "manage")) {
    return { ok: false, error: "Unauthorized" };
  }
  return { ok: true, user, access };
}

export const requirePayrollManager = () => guard(true);
export const requirePayrollViewer = () => guard(false);

/** Returns the self-pay error copy when a Payroll Admin targets their own pay, else null. */
export function selfPayBlocked(user: UserContext, targetEmployeeId: string): string | null {
  return blocksSelfPayEdit({
    role: user.role,
    access: payrollAccessOf(user),
    actorEmployeeId: user.employeeId,
    targetEmployeeId,
  })
    ? SELF_PAY_ERROR
    : null;
}
