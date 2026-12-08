"use server";

// Grant / revoke the "Payroll Admin" grant. Owner/admin only; every change is
// audited in payroll_audit_log and a failed audit write fails the action.

import { revalidatePath } from "next/cache";
import { getCurrentUser, isAdmin } from "@/lib/current-user";
import { hasFeature } from "@/config/plans";
import { createAdminSupabase } from "@/lib/supabase/server";
import { writePayrollAudit } from "@/lib/payroll/engine-config";
import type { ActionResult } from "@/types";

export type PayrollAdminRow = {
  employeeId: string;
  name: string;
  email: string | null;
  role: "manager" | "employee";
  grantedAt: string | null;
  grantedByName: string | null;
};

const PLAN_ERROR = "Payroll is available on the Business plan";

async function adminGuard() {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not authenticated" };
  if (!isAdmin(user.role)) return { ok: false as const, error: "Unauthorized" };
  // Absent plan (partial fixtures) = available; a present plan must include payroll.
  if (user.plan !== undefined && !hasFeature(user.plan, "payroll", user.customFeatures ?? null)) {
    return { ok: false as const, error: PLAN_ERROR };
  }
  return { ok: true as const, user };
}

const fullName = (r: any) => `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim();

export async function listPayrollAdmins(): Promise<ActionResult<PayrollAdminRow[]>> {
  const g = await adminGuard();
  if (!g.ok) return { success: false, error: g.error };
  const sb = createAdminSupabase();
  const { data, error } = await sb
    .from("employees")
    .select("id, first_name, last_name, email, role, payroll_access, payroll_access_granted_by, payroll_access_granted_at")
    .eq("org_id", g.user.orgId)
    .not("payroll_access", "is", null)
    .neq("status", "terminated");
  if (error) return { success: false, error: error.message };
  const rows = (data ?? []) as any[];

  const granterIds = Array.from(new Set(rows.map((r) => r.payroll_access_granted_by).filter(Boolean)));
  const names = new Map<string, string>();
  if (granterIds.length > 0) {
    const { data: granters, error: gErr } = await sb
      .from("employees")
      .select("id, first_name, last_name")
      .eq("org_id", g.user.orgId)
      .in("id", granterIds);
    if (gErr) return { success: false, error: gErr.message };
    for (const r of (granters ?? []) as any[]) names.set(r.id, fullName(r));
  }

  return {
    success: true,
    data: rows.map((r) => ({
      employeeId: r.id,
      name: fullName(r),
      email: r.email ?? null,
      role: r.role,
      grantedAt: r.payroll_access_granted_at ?? null,
      grantedByName: r.payroll_access_granted_by ? names.get(r.payroll_access_granted_by) ?? null : null,
    })),
  };
}

export async function setPayrollAccess(employeeId: string, access: "manage" | null): Promise<ActionResult<void>> {
  const g = await adminGuard();
  if (!g.ok) return { success: false, error: g.error };
  const { user } = g;
  if (access !== "manage" && access !== null) return { success: false, error: "Invalid access" };

  const sb = createAdminSupabase();
  const { data: target, error } = await sb
    .from("employees")
    .select("id, role, status, payroll_access")
    .eq("id", employeeId)
    .eq("org_id", user.orgId)
    .maybeSingle();
  if (error) return { success: false, error: error.message };
  const t = target as any;
  if (!t || t.status === "terminated") return { success: false, error: "Employee not found" };
  if (t.role === "owner" || t.role === "admin") {
    return { success: false, error: "Owners and admins already have full payroll access" };
  }

  const previous: string | null = t.payroll_access ?? null;
  if (previous === access) return { success: true, data: undefined };

  const { error: upErr } = await sb
    .from("employees")
    .update({
      payroll_access: access,
      payroll_access_granted_by: access ? user.employeeId : null,
      payroll_access_granted_at: access ? new Date().toISOString() : null,
    })
    .eq("id", employeeId)
    .eq("org_id", user.orgId);
  if (upErr) return { success: false, error: upErr.message };

  const auditErr = await writePayrollAudit(sb, user.orgId, user.employeeId, [
    {
      entity: "payroll_access",
      entityId: employeeId,
      action: "update",
      field: "payroll_access",
      oldValue: previous,
      newValue: access,
      reason: access ? "granted" : "revoked",
    },
  ]);
  if (auditErr) return { success: false, error: auditErr };

  revalidatePath("/dashboard/payroll");
  revalidatePath("/dashboard/employees");
  return { success: true, data: undefined };
}
