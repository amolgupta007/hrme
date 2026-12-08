"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2, Plus, Play, CheckCircle, Trash2, ChevronDown,
  ChevronRight, Pencil, FileText, Users, IndianRupee, Clock, Calculator, Lock, RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/ctc";
import type { RatioConfig } from "@/lib/ctc";
import { payrollTabs } from "@/lib/payroll/client-tabs";
import { PayrollSection } from "@/components/settings/payroll-section";
import { PayrollAdminsCard } from "./payroll-admins-card";
import type { MaskedRazorpayXCredentials } from "@/actions/razorpayx-credentials";
import { SalaryStructureDialog } from "./salary-structure-dialog";
import { EngineSalaryTab } from "./engine/engine-salary-tab";
import { PayrollRunDialog } from "./payroll-run-dialog";
import { EntryEditDialog } from "./entry-edit-dialog";
import { PayslipDialog } from "./payslip-dialog";
import { CTCBreakdownCard } from "./ctc-breakdown-card";
import { PayNowButton } from "./pay-now-button";
import { DisbursementTab } from "./disbursement-tab";
import { BonusIneligibleBadge } from "./bonus-ineligible-badge";
import { LatePenaltyChip } from "./late-penalty-chip";
import { ReopenRunDialog } from "./reopen-run-dialog";
import {
  calculatePayrollRun,
  reopenPayrollRun,
  processPayrollRun,
  markPayrollPaid,
  deletePayrollRun,
  getPayrollEntries,
  sendPayslipEmail,
} from "@/actions/payroll";
import type {
  SalaryStructureRow,
  PayrollRun,
  PayrollEntry,
  MyPayslip,
  MyCompensation,
  MyEngineCompensation,
  SalaryStructureConfig,
} from "@/actions/payroll";
import { EngineCompensationCard } from "./engine-compensation-card";

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  designation: string | null;
  status: string;
  role?: string;
  payroll_access?: string | null;
}

interface Props {
  /** Effective payroll manage access (owner/admin or Payroll Admin). */
  canManagePayroll: boolean;
  /** Owner/admin only: sees RazorpayX settings and the Payroll Admins card. */
  canManageAccess?: boolean;
  settingsConfig?: { active: RatioConfig; history: SalaryStructureConfig[] } | null;
  razorpayxCredentials?: MaskedRazorpayXCredentials | null;
  /** The org has set up the payroll engine: Salary Structures uses its editor. */
  engineEnabled?: boolean;
  employees: Employee[];
  salaryStructures: SalaryStructureRow[];
  payrollRuns: PayrollRun[];
  myPayslips: MyPayslip[];
  myCompensation: MyCompensation | null;
  /** Engine orgs: the engine-computed compensation (null = no salary in effect). */
  myEngineCompensation?: MyEngineCompensation | null;
  orgName: string;
  currentEmployeeName: string;
  activeConfigCreatedAt?: string | null;
  razorpayxConnected?: boolean;
  /** The viewer's own employee id (to spot their own row). */
  viewerEmployeeId?: string | null;
  /** The viewer manages payroll via a grant, not as owner/admin: self-pay guarded. */
  isPayrollAdminOnly?: boolean;
  lateFlagsByMonth?: Record<
    string,
    Array<{ employee_id: string; late_days_count: number; status: "flagged" | "overridden" }>
  >;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function monthLabel(m: string) {
  const [y, mo] = m.split("-");
  return `${MONTHS[parseInt(mo) - 1]} ${y}`;
}

function statusBadge(status: string) {
  if (status === "paid") return <Badge variant="success"><Lock className="mr-1 h-3 w-3" />Paid</Badge>;
  if (status === "processed") return <Badge variant="secondary"><Lock className="mr-1 h-3 w-3" />Processed · locked</Badge>;
  if (status === "disbursing") return <Badge variant="secondary"><Lock className="mr-1 h-3 w-3" />Paying out</Badge>;
  if (status === "disbursement_failed") return <Badge variant="destructive"><Lock className="mr-1 h-3 w-3" />Payout failed</Badge>;
  return <Badge variant="outline">Draft · editable</Badge>;
}

export function PayrollClient({
  canManagePayroll,
  canManageAccess = false,
  settingsConfig = null,
  razorpayxCredentials = null,
  engineEnabled = false,
  employees,
  salaryStructures,
  payrollRuns,
  myPayslips,
  myCompensation,
  myEngineCompensation = null,
  orgName,
  currentEmployeeName,
  activeConfigCreatedAt,
  razorpayxConnected = false,
  viewerEmployeeId = null,
  isPayrollAdminOnly = false,
  lateFlagsByMonth = {},
}: Props) {
  const router = useRouter();
  const tabs = payrollTabs(canManagePayroll);
  const [activeTab, setActiveTab] = useState(tabs[0]);

  // Dialogs
  const [salaryDialog, setSalaryDialog] = useState<{
    open: boolean;
    existing?: SalaryStructureRow | null;
  }>({ open: false });
  const [runDialog, setRunDialog] = useState(false);
  const [editEntry, setEditEntry] = useState<PayrollEntry | null>(null);
  /** Entry id of the pay slip being viewed. */
  const [viewSlip, setViewSlip] = useState<string | null>(null);

  // Expanded run
  const [expandedRun, setExpandedRun] = useState<string | null>(null);
  const [runEntries, setRunEntries] = useState<Record<string, PayrollEntry[]>>({});
  const [loadingEntries, setLoadingEntries] = useState<string | null>(null);
  const [processingRun, setProcessingRun] = useState<string | null>(null);
  const [markingPaid, setMarkingPaid] = useState<string | null>(null);
  const [deletingRun, setDeletingRun] = useState<string | null>(null);
  const [calculatingRun, setCalculatingRun] = useState<string | null>(null);
  const [reopenRun, setReopenRun] = useState<{ id: string; month: string } | null>(null);
  const [runNotes, setRunNotes] = useState<Record<string, { skipped: { name: string; reason: string }[]; excluded: { name: string; reason: string | null }[]; warnings: string[] }>>({});

  // Active employees without salary configured
  const activeEmployeeIds = new Set(employees.filter((e) => e.status === "active").map((e) => e.id));
  const configuredIds = new Set(salaryStructures.map((s) => s.employee_id));
  const unconfiguredCount = [...activeEmployeeIds].filter((id) => !configuredIds.has(id)).length;

  async function handleExpandRun(runId: string) {
    if (expandedRun === runId) {
      setExpandedRun(null);
      return;
    }
    setExpandedRun(runId);
    if (!runEntries[runId]) {
      setLoadingEntries(runId);
      const result = await getPayrollEntries(runId);
      if (result.success) setRunEntries((prev) => ({ ...prev, [runId]: result.data }));
      else toast.error(result.error);
      setLoadingEntries(null);
    }
  }

  async function refreshEntries(runId: string) {
    const entries = await getPayrollEntries(runId);
    if (entries.success) setRunEntries((prev) => ({ ...prev, [runId]: entries.data }));
  }

  async function handleCalculate(runId: string) {
    setCalculatingRun(runId);
    try {
      const result = await calculatePayrollRun(runId);
      if (!result.success) return void toast.error(result.error);
      setRunNotes((n) => ({ ...n, [runId]: result.data }));
      toast.success(`Calculated ${result.data.calculated} employee${result.data.calculated === 1 ? "" : "s"} — review, then Process to lock the month`);
      router.refresh();
      await refreshEntries(runId);
      setExpandedRun(runId);
    } finally {
      setCalculatingRun(null);
    }
  }

  async function handleProcess(runId: string) {
    setProcessingRun(runId);
    try {
      const result = await processPayrollRun(runId);
      if (result.success) {
        setRunNotes((n) => ({ ...n, [runId]: result.data }));
        toast.success("Payroll processed and locked");
        router.refresh();
        // Refresh entries
        const entries = await getPayrollEntries(runId);
        if (entries.success) setRunEntries((prev) => ({ ...prev, [runId]: entries.data }));
        setExpandedRun(runId);
      } else {
        toast.error(result.error);
      }
    } catch (err) {
      console.error("Process payroll failed:", err);
      toast.error(err instanceof Error ? err.message : "Failed to process payroll");
    } finally {
      setProcessingRun(null);
    }
  }

  async function handleMarkPaid(runId: string) {
    setMarkingPaid(runId);
    try {
      const result = await markPayrollPaid(runId);
      if (result.success) { toast.success("Payroll marked as paid"); router.refresh(); }
      else toast.error(result.error);
    } finally {
      setMarkingPaid(null);
    }
  }

  async function handleDeleteRun(runId: string) {
    if (!confirm("Delete this draft payroll run? Its calculated entries are removed, and the deletion is recorded in the payroll audit log.")) return;
    setDeletingRun(runId);
    try {
      const result = await deletePayrollRun(runId);
      if (result.success) { toast.success("Payroll run deleted"); router.refresh(); }
      else toast.error(result.error);
    } finally {
      setDeletingRun(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payroll & Compensation</h1>
          <p className="mt-1 text-muted-foreground">
            Salary structures, monthly runs, and payslips.
          </p>
        </div>
        {canManagePayroll && activeTab === "Salary Structures" && !engineEnabled && (
          <Button onClick={() => setSalaryDialog({ open: true })}>
            <Plus className="h-4 w-4 mr-2" />
            Configure Salary
          </Button>
        )}
        {canManagePayroll && activeTab === "Payroll Runs" && (
          <Button onClick={() => setRunDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Run
          </Button>
        )}
      </div>

      {/* Alert: unconfigured employees */}
      {canManagePayroll && !engineEnabled && unconfiguredCount > 0 && activeTab === "Salary Structures" && (
        <button
          type="button"
          onClick={() => setSalaryDialog({ open: true })}
          className="w-full text-left rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
        >
          {unconfiguredCount} active employee{unconfiguredCount > 1 ? "s" : ""} don&apos;t have a salary structure configured yet — click to configure.
        </button>
      )}

      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* ─── Salary Structures Tab ─── */}
      {activeTab === "Salary Structures" && engineEnabled && <EngineSalaryTab />}
      {activeTab === "Salary Structures" && !engineEnabled && (
        <div>
          {salaryStructures.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <IndianRupee className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">No salary structures configured</p>
              <p className="text-sm text-muted-foreground mt-1">
                Configure CTC for each employee to enable payroll runs.
              </p>
              <Button className="mt-4" onClick={() => setSalaryDialog({ open: true })}>
                Configure First Salary
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Employee</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Annual CTC</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Gross/Month</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Deductions/Month</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Net/Month</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">State</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {salaryStructures.map((s) => {
                    const totalDed = s.employee_pf_monthly + s.professional_tax_monthly + s.tds_monthly;
                    return (
                      <tr key={s.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium">{s.employee_name}</p>
                          {s.department && (
                            <p className="text-xs text-muted-foreground">{s.department}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          {formatINR(s.ctc)}
                          <p className="text-xs text-muted-foreground">
                            {(s.ctc / 100000).toFixed(1)} LPA
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{formatINR(s.gross_monthly)}</td>
                        <td className="px-4 py-3 text-right font-mono text-destructive">
                          −{formatINR(totalDed)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-primary">
                          {formatINR(s.net_monthly)}
                        </td>
                        <td className="px-4 py-3 capitalize text-muted-foreground text-xs">
                          {s.state}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSalaryDialog({ open: true, existing: s })}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── Payroll Runs Tab ─── */}
      {activeTab === "Payroll Runs" && (
        <div className="space-y-3">
          {payrollRuns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <Clock className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">No payroll runs yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Create a monthly payroll run to compute and disburse salaries.
              </p>
              <Button className="mt-4" onClick={() => setRunDialog(true)}>
                Create First Run
              </Button>
            </div>
          ) : (
            payrollRuns.map((run) => (
              <div key={run.id} className="rounded-xl border border-border overflow-hidden">
                {/* Run header */}
                <div className="flex items-center justify-between px-5 py-4 bg-card">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => handleExpandRun(run.id)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {expandedRun === run.id ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                    <div>
                      <p className="font-semibold">{monthLabel(run.month)}</p>
                      <p className="text-xs text-muted-foreground">
                        {run.employee_count ?? 0} employees · {run.working_days} working days
                      </p>
                    </div>
                    {statusBadge(run.status)}
                  </div>

                  <div className="flex items-center gap-6">
                    {run.total_net != null && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Total Net Payout</p>
                        <p className="font-semibold font-mono text-primary">
                          {formatINR(run.total_net)}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {run.status === "draft" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCalculate(run.id)}
                            disabled={calculatingRun === run.id || processingRun === run.id}
                            title="Work out every entry. You can review, edit and recalculate as often as you like."
                          >
                            <Calculator className="h-3.5 w-3.5 mr-1" />
                            {calculatingRun === run.id ? "Calculating…" : "Calculate"}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleProcess(run.id)}
                            disabled={processingRun === run.id || calculatingRun === run.id}
                            title="Recalculate and lock this month. Payslips and payouts come from the locked figures."
                          >
                            <Play className="h-3.5 w-3.5 mr-1" />
                            {processingRun === run.id ? "Processing…" : "Process & lock"}
                          </Button>
                        </>
                      )}
                      {run.status === "processed" && (
                        <Button size="sm" variant="ghost" onClick={() => setReopenRun({ id: run.id, month: run.month })} title="Unlock this month to correct it (before any payout)">
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />
                          Reopen
                        </Button>
                      )}
                      {run.status === "processed" && (
                        razorpayxConnected && !canManageAccess ? (
                          <span className="text-xs text-muted-foreground">
                            Payouts are sent by an owner or admin.
                          </span>
                        ) : razorpayxConnected ? (
                          <PayNowButton runId={run.id} />
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleMarkPaid(run.id)}
                            disabled={markingPaid === run.id}
                          >
                            <CheckCircle className="h-3.5 w-3.5 mr-1" />
                            {markingPaid === run.id ? "…" : "Mark Paid"}
                          </Button>
                        )
                      )}
                      {(run.status === "processed" || run.status === "paid") && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            const r = await sendPayslipEmail(run.id);
                            if (!r.success) { toast.error(r.error); return; }
                            toast.success(`Sent ${r.data.sent} payslip(s)${r.data.failed > 0 ? `, ${r.data.failed} failed` : ""}`);
                          }}
                        >
                          Send payslips
                        </Button>
                      )}
                      {run.status === "draft" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete draft run"
                          title="Delete draft run"
                          onClick={() => handleDeleteRun(run.id)}
                          disabled={deletingRun === run.id}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Entries */}
                {expandedRun === run.id && (
                  <div className="border-t border-border">
                    {loadingEntries === run.id ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">Loading entries…</div>
                    ) : (runEntries[run.id] ?? []).length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">
                        No entries yet. Click Calculate to work out this month&apos;s salaries.
                      </div>
                    ) : (
                      <table className="w-full text-sm">
                        <thead className="bg-muted/30 border-b border-border">
                          <tr>
                            <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Employee</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Gross</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">PF</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">PT</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">TDS</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">LOP</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Adjustments</th>
                            <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Net Pay</th>
                            <th className="px-4 py-2.5" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {(runEntries[run.id] ?? []).map((entry) => {
                            const lateFlag = (lateFlagsByMonth[run.month] ?? []).find(
                              (f) => f.employee_id === entry.employee_id
                            );
                            // A Payroll Admin can't change their own pay (server-enforced too).
                            const ownPayLocked =
                              isPayrollAdminOnly && viewerEmployeeId != null && entry.employee_id === viewerEmployeeId;
                            return (
                            <tr key={entry.id} className="hover:bg-muted/20">
                              <td className="px-4 py-2.5">
                                <p className="font-medium">{entry.employee_name}</p>
                                {entry.department && (
                                  <p className="text-xs text-muted-foreground">{entry.department}</p>
                                )}
                                {lateFlag && (
                                  <div className="mt-1">
                                    <BonusIneligibleBadge
                                      employeeId={entry.employee_id}
                                      month={run.month}
                                      lateDays={lateFlag.late_days_count}
                                      status={lateFlag.status}
                                      onOverridden={() => router.refresh()}
                                      readOnly={ownPayLocked}
                                    />
                                  </div>
                                )}
                                {entry.late_penalty_deduction > 0 && (
                                  <div className="mt-1">
                                    <LatePenaltyChip
                                      employeeId={entry.employee_id}
                                      month={run.month}
                                      penaltyDays={entry.late_penalty_days}
                                      amount={entry.late_penalty_deduction}
                                      onWaived={() => router.refresh()}
                                      readOnly={ownPayLocked}
                                    />
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono">{formatINR(entry.gross_salary)}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{formatINR(entry.employee_pf)}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{formatINR(entry.professional_tax)}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{formatINR(entry.tds)}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                                {entry.lop_days > 0 ? (
                                  <span className="text-destructive">{entry.lop_days}d</span>
                                ) : "—"}
                                {entry.edited && <span className="ml-1 text-[10px] text-muted-foreground" title="Set by hand — kept when the month is recalculated">✎</span>}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono">
                                {entry.total_line_items !== 0 ? formatINR(entry.total_line_items) : "—"}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-semibold text-primary">
                                {formatINR(entry.net_pay)}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-1">
                                  {run.status === "draft" && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setEditEntry(entry)}
                                      title="Edit entry"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setViewSlip(entry.id)}
                                    title="View payslip"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                        {/* Summary row */}
                        <tfoot className="border-t border-border bg-muted/30">
                          <tr>
                            <td className="px-4 py-2.5 font-semibold" colSpan={7}>
                              Total ({runEntries[run.id]?.length ?? 0} employees)
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-primary">
                              {formatINR(
                                (runEntries[run.id] ?? []).reduce((s, e) => s + e.net_pay, 0)
                              )}
                            </td>
                            <td />
                          </tr>
                        </tfoot>
                      </table>
                    )}
                    {runNotes[run.id] && (runNotes[run.id].skipped.length > 0 || runNotes[run.id].excluded.length > 0 || runNotes[run.id].warnings.length > 0) && (
                      <div className="space-y-1 border-t border-border px-5 py-3 text-xs text-muted-foreground">
                        {runNotes[run.id].skipped.length > 0 && (
                          <p><span className="font-medium text-foreground">Not paid this month:</span> {runNotes[run.id].skipped.map((x) => `${x.name} — ${x.reason}`).join("; ")}</p>
                        )}
                        {runNotes[run.id].excluded.length > 0 && (
                          <p><span className="font-medium text-foreground">Not on this company&apos;s payroll:</span> {runNotes[run.id].excluded.map((x) => x.name + (x.reason ? ` (${x.reason})` : "")).join("; ")}</p>
                        )}
                        {runNotes[run.id].warnings.map((w) => <p key={w} className="text-amber-700 dark:text-amber-400">{w}</p>)}
                      </div>
                    )}
                    {razorpayxConnected && canManageAccess && (run.status === "processed" || run.status === "paid" || run.status === "disbursing" || run.status === "disbursement_failed") && (
                      <div className="border-t border-border p-5">
                        <h3 className="text-sm font-semibold mb-3">Disbursement (RazorpayX)</h3>
                        <DisbursementTab runId={run.id} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── Settings Tab ─── */}
      {activeTab === "Settings" && canManagePayroll && (
        <div className="space-y-4">
          {settingsConfig ? (
            <PayrollSection
              activeConfig={settingsConfig.active}
              history={settingsConfig.history}
              razorpayxCredentials={razorpayxCredentials}
              showRazorpayX={canManageAccess}
              showSettingsLink={false}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              Couldn&apos;t load payroll settings. Refresh to try again.
            </p>
          )}
          {canManageAccess && <PayrollAdminsCard employees={employees} />}
        </div>
      )}

      {/* ─── My Payslips Tab ─── */}
      {activeTab === "My Payslips" && (
        <div>
          {myPayslips.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">No payslips yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Your payslips will appear here once payroll is processed.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Month</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Gross</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Deductions</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Net Pay</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myPayslips.map((slip) => (
                    <tr key={slip.entry_id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{monthLabel(slip.month)}</td>
                      <td className="px-4 py-3 text-right font-mono">
                        {formatINR(slip.gross_salary + slip.bonus)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-destructive">
                        −{formatINR(slip.total_deductions)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-primary">
                        {formatINR(slip.net_pay)}
                      </td>
                      <td className="px-4 py-3">{statusBadge(slip.status)}</td>
                      <td className="px-4 py-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewSlip(slip.entry_id)}
                        >
                          <FileText className="h-3.5 w-3.5 mr-1" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── My Compensation Tab ─── */}
      {activeTab === "My Compensation" && (
        <div className="max-w-3xl">
          {engineEnabled ? (
            myEngineCompensation ? (
              <EngineCompensationCard data={myEngineCompensation} />
            ) : (
              <div className="rounded-xl border border-dashed border-border p-12 text-center">
                <IndianRupee className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium">Compensation not set up yet</p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  Your salary hasn&apos;t been set up by your HR admin yet. It will appear here once it is.
                </p>
              </div>
            )
          ) : myCompensation ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Annual CTC</p>
                  <p className="text-3xl font-bold mt-1">{formatINR(myCompensation.ctc)}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Effective from{" "}
                    {new Date(myCompensation.effective_from).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right text-xs text-muted-foreground space-y-0.5">
                  {myCompensation.designation && (
                    <p><span className="font-medium text-foreground">{myCompensation.designation}</span></p>
                  )}
                  {myCompensation.department && (
                    <p>{myCompensation.department}</p>
                  )}
                  <p>
                    {myCompensation.state}
                    {myCompensation.is_metro ? " · Metro" : ""}
                  </p>
                </div>
              </div>

              <CTCBreakdownCard
                ctc={myCompensation.ctc}
                state={myCompensation.state}
                isMetro={myCompensation.is_metro}
                includeHra={myCompensation.include_hra}
              />

              <p className="text-xs text-muted-foreground">
                This is your current compensation structure. Figures are computed using Indian tax slabs (FY 2025-26, New Regime).
                For questions about any component, contact your HR admin.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <IndianRupee className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">Compensation not set up yet</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                Your salary structure hasn&apos;t been configured by your HR admin yet.
                It will appear here once it&apos;s set up.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      {reopenRun && (
        <ReopenRunDialog
          month={reopenRun.month}
          onClose={() => setReopenRun(null)}
          onConfirm={async (reason) => {
            const res = await reopenPayrollRun(reopenRun.id, reason);
            if (!res.success) return res.error;
            toast.success(`${monthLabel(reopenRun.month)} reopened — recalculate, then process again`);
            setReopenRun(null);
            router.refresh();
            return null;
          }}
        />
      )}

      <SalaryStructureDialog
        open={salaryDialog.open}
        onClose={() => { setSalaryDialog({ open: false }); router.refresh(); }}
        employees={employees.filter((e) => e.status === "active")}
        existing={salaryDialog.existing}
        activeConfigCreatedAt={activeConfigCreatedAt}
      />

      <PayrollRunDialog open={runDialog} onClose={() => { setRunDialog(false); router.refresh(); }} />

      {editEntry && (
        <EntryEditDialog
          open
          onClose={() => { setEditEntry(null); router.refresh(); if (expandedRun) void refreshEntries(expandedRun); }}
          entry={editEntry}
        />
      )}

      {viewSlip && (
        <PayslipDialog
          open
          onClose={() => setViewSlip(null)}
          entryId={viewSlip}
        />
      )}
    </div>
  );
}
