"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Clock, LogIn, LogOut, Users, CheckCircle, Timer, Calendar } from "lucide-react";
import { clockIn, clockOut, listAttendance } from "@/actions/attendance";
import type { AttendanceRecord, TodayStatus } from "@/actions/attendance";
import type { Employee } from "@/types";
import { RosterGrid } from "./roster-grid";
import type { RosterGrid as RosterGridData } from "@/actions/shifts";
import type { WeekOffPolicy } from "@/lib/attendance/week-off";
import { OvertimeTab } from "./overtime-tab";
import { DailyAttendanceTab } from "./daily-attendance-tab";
import { AttendanceReportsTab } from "./attendance-reports-tab";
import { LatePenaltiesTab } from "./late-penalties-tab";
import { WorkArrangementBadge } from "@/components/employees/work-arrangement-badge";
import { MyLateBanner } from "./my-late-banner";
import type { MyLateStatus } from "@/actions/late-policy";
import { PunchTimelineDialog } from "./punch-timeline-dialog";
import { MyScheduleCard } from "./my-schedule-card";
import type { MyScheduleDay } from "@/lib/attendance/schedule-resolve";
import type { OvertimeRecord } from "@/actions/overtime";
import type { OvertimeSettings } from "@/lib/attendance/overtime-types";

// The request may still have reached the server, so the refresh shows the real state.
const CONNECTION_LOST = "Couldn't reach the server. Check your connection, then try again.";

interface Props {
  today: TodayStatus | null;
  history: AttendanceRecord[];
  team: { present: number; absent: number; total: number; records: AttendanceRecord[] } | null;
  employees: Employee[];
  isManager: boolean;
  isAdmin: boolean;
  attendancePayrollEnabled: boolean;
  activeShift: { id: string; name: string; start_time: string; end_time: string; is_overnight: boolean } | null;
  mySchedule: MyScheduleDay[];
  roster: RosterGridData | null;
  weekOff: WeekOffPolicy | null;
  weekOffByEmployee: Record<string, WeekOffPolicy>;
  rosterRange: { from: string; to: string };
  overtimeRecords: OvertimeRecord[];
  overtimeSettings: OvertimeSettings;
  /** The viewer's own late count this month (null when no late policy covers them). */
  lateStatus?: MyLateStatus | null;
}

function formatTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatDuration(minutes: number | null) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Web-only timekeeping: when the web/app clock-in and the device disagree,
 * show where the device saw them (context for disputes). Hidden when the device
 * itself is the timekeeper (its first punch IS the clock-in).
 */
function WfhChip() {
  return (
    <span
      className="inline-flex items-center rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
      title="Approved work-from-home day"
    >
      WFH
    </span>
  );
}

function SeenAtOffice({ rec }: { rec: AttendanceRecord }) {
  if (!rec.device_first_seen_at || !rec.clock_in_at || rec.source === "device") return null;
  return (
    <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      at office {formatTime(rec.device_first_seen_at)}
    </span>
  );
}

function NotClockedInChip() {
  return (
    <span
      className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
      title="Seen at the office by the biometric device, but didn't clock in on the web"
    >
      Not clocked in
    </span>
  );
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function AttendanceClient({ today, history, team, employees, isManager, isAdmin, attendancePayrollEnabled, activeShift, mySchedule, roster, weekOff, weekOffByEmployee, rosterRange, overtimeRecords, overtimeSettings, lateStatus }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [liveTime, setLiveTime] = useState("");
  const [activeTab, setActiveTab] = useState<"my" | "team" | "roster" | "overtime" | "daily" | "reports" | "late">(isManager ? "team" : "my");

  // Deep link: /dashboard/attendance?tab=reports (assistant "Take me there", help articles).
  // Each tab still checks the viewer's role when it renders, so a link can't widen access.
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    const map: Record<string, typeof activeTab> = {
      my: "my", team: "team", "team-today": "team", roster: "roster", overtime: "overtime",
      daily: "daily", locations: "daily", reports: "reports", late: "late",
    };
    if (tab && map[tab]) setActiveTab(map[tab]);
  }, []);
  const [filterEmployee, setFilterEmployee] = useState("");
  const [punchTimeline, setPunchTimeline] = useState<AttendanceRecord | null>(null);
  const [filteredHistory, setFilteredHistory] = useState<AttendanceRecord[]>(history);

  const isClockedIn = today?.isClockedIn ?? false;
  const clockInTime = today?.record?.clock_in_at ?? null;
  // Multi-session days: the timer runs from the CURRENT session's start and adds
  // the minutes already logged in earlier sessions (breaks don't count).
  const multiSession = today?.multiSession ?? false;
  const sessions = today?.sessions ?? [];
  const timerStart = multiSession ? today?.currentSessionStartAt ?? null : clockInTime;
  const timerBaseSeconds = multiSession ? (today?.closedMinutes ?? 0) * 60 : 0;
  const clockedOutForNow = multiSession && !isClockedIn && !!today?.record?.clock_in_at;

  // Live elapsed timer
  useEffect(() => {
    if (!isClockedIn || !timerStart) { setLiveTime(""); return; }
    const update = () => {
      const elapsed = timerBaseSeconds + Math.floor((Date.now() - new Date(timerStart).getTime()) / 1000);
      const h = Math.floor(elapsed / 3600);
      const m = Math.floor((elapsed % 3600) / 60);
      const s = elapsed % 60;
      setLiveTime(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [isClockedIn, timerStart, timerBaseSeconds]);

  async function handleClockIn() {
    setLoading(true);
    try {
      const result = await clockIn();
      // A dropped connection (or a deploy mid-request) can resolve the server
      // action with no result at all — never read .success off undefined.
      if (!result) { toast.error(CONNECTION_LOST); router.refresh(); return; }
      if (result.success) { toast.success("Clocked in successfully"); router.refresh(); }
      else toast.error(result.error);
    } catch {
      toast.error(CONNECTION_LOST);
      router.refresh();
    } finally { setLoading(false); }
  }

  async function handleClockOut() {
    setLoading(true);
    try {
      const result = await clockOut();
      if (!result) { toast.error(CONNECTION_LOST); router.refresh(); return; }
      if (result.success) {
        const mins = result.data.total_minutes;
        toast.success(`Clocked out — ${formatDuration(mins)} logged`);
        router.refresh();
      } else toast.error(result.error);
    } catch {
      toast.error(CONNECTION_LOST);
      router.refresh();
    } finally { setLoading(false); }
  }

  async function handleFilterEmployee(empId: string) {
    setFilterEmployee(empId);
    if (!empId) { setFilteredHistory(history); return; }
    const result = await listAttendance({
      employeeId: empId,
      from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    });
    if (result.success) setFilteredHistory(result.data);
    else toast.error(result.error);
  }

  const todayDate = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Attendance</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{todayDate}</p>
      </div>

      {activeShift && (
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          Today&apos;s shift: <span className="font-medium text-foreground">{activeShift.name}</span>
          <span>·</span>
          <span>{activeShift.start_time}–{activeShift.end_time}</span>
          {activeShift.is_overnight && <span className="text-amber-600">overnight</span>}
        </div>
      )}

      {/* Clock in/out card */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Today&apos;s Status</p>
            {!today?.record || !today.record.clock_in_at ? (
              <div>
                <p className="text-2xl font-bold text-foreground">Not clocked in</p>
                {today?.record?.device_first_seen_at && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Seen at the office at {formatTime(today.record.device_first_seen_at)} — clock in here to start your day.
                  </p>
                )}
              </div>
            ) : isClockedIn ? (
              <div>
                <p className="text-2xl font-bold text-primary font-mono">{liveTime || "—"}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {sessions.length > 1
                    ? `Back in at ${formatTime(timerStart)} · first in at ${formatTime(clockInTime)}`
                    : `Clocked in at ${formatTime(clockInTime)}`}
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                  <p className="text-2xl font-bold text-foreground">{formatDuration(today.record.total_minutes)}</p>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {clockedOutForNow
                    ? `Clocked out at ${formatTime(today.record.clock_out_at)} — clock in again any time today`
                    : `${formatTime(today.record.clock_in_at)} → ${formatTime(today.record.clock_out_at)}`}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {!today?.record || (!isClockedIn && !today.record.clock_out_at) || clockedOutForNow ? (
              <button
                onClick={handleClockIn}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-60 transition-all"
              >
                <LogIn className="h-4 w-4" />
                {clockedOutForNow ? "Clock In Again" : "Clock In"}
              </button>
            ) : isClockedIn ? (
              <button
                onClick={handleClockOut}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-destructive px-6 py-3 text-sm font-semibold text-destructive-foreground shadow-sm hover:bg-destructive/90 disabled:opacity-60 transition-all"
              >
                <LogOut className="h-4 w-4" />
                Clock Out
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle className="h-4 w-4" />
                Attendance complete
              </div>
            )}
          </div>
        </div>

        {/* Stats row */}
        {today?.record && (
          <div className="mt-5 grid grid-cols-3 gap-4 border-t border-border pt-4">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Clock In</p>
              <p className="text-sm font-semibold">{formatTime(today.record.clock_in_at)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Clock Out</p>
              <p className="text-sm font-semibold">{formatTime(today.record.clock_out_at)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Hours Logged</p>
              <p className="text-sm font-semibold">{formatDuration(today.record.total_minutes)}</p>
            </div>
          </div>
        )}

        {sessions.length > 1 && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Today&apos;s sessions</p>
            <ul className="space-y-1">
              {sessions.map((sess, i) => (
                <li key={sess.inAt} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Session {i + 1}</span>
                  <span className="font-mono">
                    {formatTime(sess.inAt)} → {sess.outAt ? formatTime(sess.outAt) : "now"}
                  </span>
                  <span className="w-16 text-right font-semibold">
                    {sess.minutes === null ? <span className="text-primary">Active</span> : formatDuration(sess.minutes)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* The viewer's own late arrivals this month */}
      {lateStatus && lateStatus.lateCount > 0 && <MyLateBanner status={lateStatus} />}

      {/* Manager team overview */}
      {isManager && team && (
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Present Today", value: team.present, icon: <CheckCircle className="h-5 w-5 text-emerald-500" />, color: "bg-emerald-50 dark:bg-emerald-950/40" },
            { label: "Not Clocked In", value: team.absent, icon: <Clock className="h-5 w-5 text-amber-500" />, color: "bg-amber-50 dark:bg-amber-950/40" },
            { label: "Total Employees", value: team.total, icon: <Users className="h-5 w-5 text-primary" />, color: "bg-primary/5" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${stat.color}`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      {isManager && (
        <div className="flex gap-1 border-b border-border">
          {[
            { label: "Team Today", value: "team" },
            { label: "Roster", value: "roster" },
            ...(isAdmin && overtimeSettings.enabled ? [{ label: "Overtime", value: "overtime" }] : []),
            ...(isAdmin ? [{ label: "Locations", value: "daily" }] : []),
            ...(isAdmin ? [{ label: "Reports", value: "reports" }] : []),
            ...(isAdmin ? [{ label: "Late arrivals", value: "late" }] : []),
            { label: "My History", value: "my" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value as "my" | "team" | "roster" | "overtime" | "daily" | "reports" | "late")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.value
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Team today tab */}
      {activeTab === "team" && isManager && team && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3 border-b border-border">
            <p className="text-sm font-semibold">Today&apos;s Attendance</p>
          </div>
          {team.records.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Clock className="mx-auto h-8 w-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">No one has clocked in yet today.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {team.records.map((rec) => (
                <div key={rec.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                      {rec.employee_name}
                      <WorkArrangementBadge arrangement={rec.work_arrangement} />
                      {rec.is_wfh && <WfhChip />}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      {rec.clock_in_at ? (
                        <>
                          In: {formatTime(rec.clock_in_at)}
                          {rec.clock_out_at ? ` · Out: ${formatTime(rec.clock_out_at)}` : " · Still in"}
                        </>
                      ) : (
                        <>Seen at office {formatTime(rec.device_first_seen_at)}</>
                      )}
                      <SeenAtOffice rec={rec} />
                    </p>
                  </div>
                  <div className="text-right">
                    {!rec.clock_in_at && rec.device_first_seen_at ? (
                      <NotClockedInChip />
                    ) : rec.total_minutes && rec.clock_out_at ? (
                      <span className="text-sm font-semibold text-foreground">{formatDuration(rec.total_minutes)}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        <Timer className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Roster tab */}
      {activeTab === "roster" && isManager && roster && (
        <RosterGrid initial={roster} weekOff={weekOff} weekOffByEmployee={weekOffByEmployee} from={rosterRange.from} to={rosterRange.to} />
      )}

      {/* Overtime tab */}
      {activeTab === "overtime" && isAdmin && overtimeSettings.enabled && (
        <OvertimeTab records={overtimeRecords} settings={overtimeSettings} isAdmin={isAdmin} />
      )}

      {activeTab === "daily" && isAdmin && <DailyAttendanceTab />}

      {activeTab === "reports" && isAdmin && <AttendanceReportsTab />}

      {activeTab === "late" && isAdmin && <LatePenaltiesTab />}

      {/* My schedule + history tab */}
      {(activeTab === "my" || !isManager) && (
        <div className="space-y-6">
        <MyScheduleCard schedule={mySchedule} />
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-semibold">Last 30 Days</p>
            </div>
            {isManager && (
              <select
                className="text-sm rounded-lg border border-input bg-background px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary"
                value={filterEmployee}
                onChange={(e) => handleFilterEmployee(e.target.value)}
              >
                <option value="">{isAdmin ? "All employees" : "My team"}</option>
                {employees.map((emp: any) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.first_name} {emp.last_name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {filteredHistory.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Clock className="mx-auto h-8 w-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">No attendance records yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredHistory.map((rec) => (
                <div key={rec.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">{formatDate(rec.date)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap">
                      {!rec.clock_in_at && rec.device_first_seen_at ? (
                        <>Seen at office {formatTime(rec.device_first_seen_at)}</>
                      ) : rec.clock_in_at && !rec.clock_out_at ? (
                        <>{formatTime(rec.clock_in_at)} · Still in</>
                      ) : (
                        <>{formatTime(rec.clock_in_at)} → {formatTime(rec.clock_out_at)}</>
                      )}
                      <SeenAtOffice rec={rec} />
                      {rec.source === "device" && (
                        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          via device
                        </span>
                      )}
                      {rec.auto_closed && (
                        <span
                          className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                          title="No clock-out was recorded, so the system closed the day at midnight"
                        >
                          Auto clock-out
                        </span>
                      )}
                      {rec.is_wfh && <WfhChip />}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      {!rec.clock_in_at && rec.device_first_seen_at ? (
                        <NotClockedInChip />
                      ) : rec.total_minutes && rec.clock_out_at ? (
                        <span className={`text-sm font-semibold ${rec.total_minutes >= 480 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                          {formatDuration(rec.total_minutes)}
                        </span>
                      ) : rec.clock_in_at && !rec.clock_out_at ? (
                        <span className="text-xs text-primary font-medium">In progress</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                    <button
                      onClick={() => setPunchTimeline(rec)}
                      className="rounded-md border px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
                      title="View punch timeline"
                    >
                      View punches
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
      )}

      {punchTimeline && (
        <PunchTimelineDialog
          open={!!punchTimeline}
          onOpenChange={(v) => {
            if (!v) {
              setPunchTimeline(null);
              router.refresh();
            }
          }}
          employeeId={punchTimeline.employee_id}
          date={punchTimeline.date}
          employeeName={punchTimeline.employee_name}
          canApprove={isAdmin || isManager}
          canVoid={isAdmin}
          readOnly={!(isAdmin || isManager)}
        />
      )}

      {attendancePayrollEnabled && (
        <p className="text-xs text-muted-foreground text-center">
          Overtime hours from attendance are included in monthly payroll runs.
        </p>
      )}
    </div>
  );
}
