"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";
import {
  listPayrollAdmins,
  setPayrollAccess,
  type PayrollAdminRow,
} from "@/actions/payroll-access";

interface EmployeeOption {
  id: string;
  first_name: string;
  last_name: string;
  status: string;
  role?: string;
  payroll_access?: string | null;
}

export function PayrollAdminsCard({ employees }: { employees: EmployeeOption[] }) {
  const [rows, setRows] = useState<PayrollAdminRow[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await listPayrollAdmins();
    if (res.success) setRows(res.data);
    else {
      setRows([]);
      toast.error(res.error);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const change = async (employeeId: string, access: "manage" | null) => {
    setBusyId(employeeId);
    const res = await setPayrollAccess(employeeId, access);
    setBusyId(null);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success(access ? "Payroll Admin added" : "Payroll Admin removed");
    setPickerOpen(false);
    await load();
  };

  const grantedIds = new Set((rows ?? []).map((r) => r.employeeId));
  const candidates = employees.filter(
    (e) =>
      e.status !== "terminated" &&
      (e.role === "manager" || e.role === "employee") &&
      !grantedIds.has(e.id),
  );

  return (
    <div className="rounded-lg border bg-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Payroll Admins
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            For your accountant or payroll person. Full access to payroll, nothing else.
          </p>
        </div>
        <Button size="sm" onClick={() => setPickerOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Add payroll admin
        </Button>
      </div>

      {rows === null ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No Payroll Admins yet.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {rows.map((r) => (
            <li key={r.employeeId} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {r.name} <span className="font-normal text-muted-foreground capitalize">· {r.role}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.grantedByName || r.grantedAt
                    ? `Granted${r.grantedByName ? ` by ${r.grantedByName}` : ""}${r.grantedAt ? ` on ${formatDate(r.grantedAt)}` : ""}`
                    : "Granted"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={busyId === r.employeeId}
                onClick={() => change(r.employeeId, null)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add payroll admin</DialogTitle>
            <DialogDescription>
              Pick an employee. They get full access to payroll, nothing else.
            </DialogDescription>
          </DialogHeader>
          {candidates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No eligible employees.</p>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y rounded-md border">
              {candidates.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="text-sm">
                    {e.first_name} {e.last_name}
                    <span className="text-muted-foreground capitalize"> · {e.role}</span>
                  </span>
                  <Button size="sm" disabled={busyId === e.id} onClick={() => change(e.id, "manage")}>
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
