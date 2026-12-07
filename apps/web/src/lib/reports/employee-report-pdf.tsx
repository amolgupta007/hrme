// Server-side PDF for the per-employee report (renderToBuffer), same toolkit and
// palette as attendance-pdf.tsx. Portrait A4; every employee starts on a new
// page so the "everyone" download is one file that splits cleanly by person.
import React from "react";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import {
  STATUS_LABELS, penaltyLabel, titleCase,
  type EmployeeReport, type EmployeeReportBundle,
} from "./employee-report";

const TEAL = "#17806D";
const INK = "#0B1220";
const MUTE = "#5B6472";
const HAIR = "#E4E7EB";
const HEAD_BG = "#F3F5F7";
const AMBER = "#B45309";
const RED = "#B91C1C";

const s = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 8, color: INK, paddingTop: 54, paddingBottom: 36, paddingHorizontal: 32 },

  top: { position: "absolute", top: 18, left: 32, right: 32, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderBottomWidth: 0.6, borderBottomColor: TEAL, paddingBottom: 5 },
  org: { fontSize: 11, fontFamily: "Helvetica-Bold" },
  sub: { fontSize: 7.5, color: MUTE, marginTop: 1 },
  period: { fontSize: 7.5, color: MUTE, textAlign: "right" },

  footer: { position: "absolute", bottom: 14, left: 32, right: 32, flexDirection: "row", justifyContent: "space-between" },
  footText: { fontSize: 6.5, color: MUTE },

  name: { fontSize: 15, fontFamily: "Helvetica-Bold" },
  role: { fontSize: 8.5, color: TEAL, marginTop: 2 },

  profileGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 8, borderWidth: 0.5, borderColor: HAIR, borderRadius: 2 },
  profileCell: { width: "33.33%", paddingVertical: 4, paddingHorizontal: 6, borderBottomWidth: 0.5, borderBottomColor: HAIR },
  label: { fontSize: 6.3, color: MUTE, textTransform: "uppercase", letterSpacing: 0.3 },
  value: { fontSize: 8, marginTop: 1 },

  h2: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: TEAL, marginTop: 12, marginBottom: 4 },
  note: { fontSize: 7, color: MUTE, marginBottom: 3 },

  tiles: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -2 },
  tile: { width: "25%", padding: 2 },
  tileInner: { backgroundColor: HEAD_BG, borderRadius: 2, paddingVertical: 5, paddingHorizontal: 6 },
  tileValue: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  tileLabel: { fontSize: 6.5, color: MUTE, marginTop: 1 },

  table: { borderWidth: 0.5, borderColor: HAIR, borderRadius: 2 },
  thead: { flexDirection: "row", backgroundColor: HEAD_BG, borderBottomWidth: 0.5, borderBottomColor: HAIR },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: HAIR },
  th: { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: MUTE, paddingVertical: 3, paddingHorizontal: 4 },
  td: { fontSize: 7.3, paddingVertical: 2.5, paddingHorizontal: 4 },
  empty: { fontSize: 7.3, color: MUTE, paddingVertical: 4, paddingHorizontal: 4 },
});

type Col = { title: string; width: string; align?: "left" | "right" | "center" };

function Table({ cols, rows, empty }: { cols: Col[]; rows: Array<Array<{ text: string; color?: string; bold?: boolean }>>; empty: string }) {
  return (
    <View style={s.table}>
      <View style={s.thead} fixed>
        {cols.map((c) => (
          <Text key={c.title} style={[s.th, { width: c.width, textAlign: c.align ?? "left" }]}>{c.title}</Text>
        ))}
      </View>
      {rows.length === 0 ? (
        <Text style={s.empty}>{empty}</Text>
      ) : (
        rows.map((row, i) => (
          <View key={i} style={s.tr} wrap={false}>
            {row.map((cell, j) => (
              <Text
                key={j}
                style={[
                  s.td,
                  { width: cols[j].width, textAlign: cols[j].align ?? "left" },
                  cell.color ? { color: cell.color } : {},
                  cell.bold ? { fontFamily: "Helvetica-Bold" } : {},
                ]}
              >
                {cell.text}
              </Text>
            ))}
          </View>
        ))
      )}
    </View>
  );
}

const fmtDate = (d: string | null | undefined) =>
  d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "—";
const fmtDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const fmtMonth = (m: string) =>
  new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
const hours = (min: number) => (min / 60).toFixed(1);

const STATUS_COLOR: Record<string, string> = { A: RED, HD: AMBER, P: AMBER, L: TEAL };

function EmployeeSection({ r, bundle }: { r: EmployeeReport; bundle: EmployeeReportBundle }) {
  const p = r.profile;
  const sum = r.attendance.summary;
  const role = [p.designation, p.department].filter(Boolean).join(" · ");

  const profileCells: Array<[string, string]> = [
    ["Employee code", p.employeeCode ?? "—"],
    ["Date of joining", fmtDate(p.dateOfJoining)],
    ["Status", titleCase(p.status) || "—"],
    ["Employment type", titleCase(p.employmentType) || "—"],
    ["Work arrangement", titleCase(p.workArrangement) || "—"],
    ["Reporting manager(s)", p.managers.join(", ") || "—"],
    ["Email", p.email ?? "—"],
    ["Phone", p.phone ?? "—"],
    ["Department", p.department ?? "—"],
  ];

  const tiles: Array<[string, string]> = [
    [String(r.attendance.daysPresent), "Days present"],
    [String(sum.absents), "Absent"],
    [String(sum.leaves), "Leave days"],
    [String(sum.wfhDays), "Work from home days"],
    [String(r.lateCount), "Late arrivals"],
    [r.averageClockIn ?? "—", "Average clock-in"],
    [hours(r.attendance.totalMinutes), "Total hours"],
    [String(r.autoClockOutDays), "Forgot to clock out"],
  ];

  const approvedLeaves = r.leaves.filter((l) => l.status === "approved");
  const excusedDates = new Set(r.lateDays.filter((l) => l.excused).map((l) => l.date));
  const approvedWfh = r.wfh.filter((w) => w.status === "approved").length;

  return (
    <Page size="A4" style={s.page} wrap>
      <View style={s.top} fixed>
        <View>
          <Text style={s.org}>{bundle.orgName}</Text>
          <Text style={s.sub}>Employee report</Text>
        </View>
        <View>
          <Text style={s.period}>{fmtDate(bundle.from)} – {fmtDate(bundle.to)}</Text>
          <Text style={s.period}>{p.name}</Text>
        </View>
      </View>

      <Text style={s.name}>{p.name}</Text>
      {role ? <Text style={s.role}>{role}</Text> : null}

      <View style={s.profileGrid}>
        {profileCells.map(([k, v]) => (
          <View key={k} style={s.profileCell}>
            <Text style={s.label}>{k}</Text>
            <Text style={s.value}>{v}</Text>
          </View>
        ))}
      </View>

      <Text style={s.h2}>Summary</Text>
      <View style={s.tiles}>
        {tiles.map(([v, k]) => (
          <View key={k} style={s.tile}>
            <View style={s.tileInner}>
              <Text style={s.tileValue}>{v}</Text>
              <Text style={s.tileLabel}>{k}</Text>
            </View>
          </View>
        ))}
      </View>
      <Text style={[s.note, { marginTop: 3 }]}>
        Full days {sum.fullDays} · Half days {sum.halfDays} · Holidays {sum.holidays} · Week-offs {sum.weekOffs}
        {sum.notClockedIn ? ` · Present but not clocked in ${sum.notClockedIn}` : ""}
      </Text>

      <Text style={s.h2}>Leave balance · {bundle.balanceYear}</Text>
      <Table
        cols={[
          { title: "Leave type", width: "40%" },
          { title: "Entitled", width: "20%", align: "right" },
          { title: "Used", width: "20%", align: "right" },
          { title: "Remaining", width: "20%", align: "right" },
        ]}
        empty="No leave policies set up."
        rows={r.balances.map((b) => [
          { text: b.policyName },
          { text: b.noBalance ? "—" : String(b.entitled) },
          { text: String(b.used) },
          b.noBalance ? { text: "No balance", color: MUTE } : { text: String(b.remaining), bold: true },
        ])}
      />

      <Text style={[s.note, { marginTop: 3 }]}>
        Used = approved leave in {bundle.balanceYear} plus any leave deducted for late arrivals.
      </Text>

      <Text style={s.h2}>Leave requests in this period · {approvedLeaves.length} approved</Text>
      <Table
        cols={[
          { title: "Dates", width: "26%" },
          { title: "Type", width: "18%" },
          { title: "Days", width: "8%", align: "right" },
          { title: "Status", width: "13%" },
          { title: "Applied", width: "13%" },
          { title: "Reason", width: "22%" },
        ]}
        empty="No leave requests in this period."
        rows={r.leaves.map((l) => [
          { text: l.startDate === l.endDate ? fmtDate(l.startDate) : `${fmtDate(l.startDate)} – ${fmtDate(l.endDate)}` },
          { text: l.halfDay ? `${l.policyName} (${l.halfDay.toLowerCase()})` : l.policyName },
          { text: String(l.days) },
          { text: titleCase(l.status), color: l.status === "approved" ? TEAL : l.status === "rejected" ? RED : MUTE },
          { text: fmtDate(l.appliedOn) },
          { text: (l.reason ?? "").slice(0, 60) },
        ])}
      />

      <Text style={s.h2}>Late arrivals · {r.lateCount} counted, {r.lateMinutesTotal} min in total</Text>
      <Table
        cols={[
          { title: "Date", width: "35%" },
          { title: "Clocked in", width: "25%" },
          { title: "Minutes late", width: "20%", align: "right" },
          { title: "", width: "20%" },
        ]}
        empty="No late arrivals in this period."
        rows={r.lateDays.map((l) => [
          { text: fmtDay(l.date) },
          { text: l.clockIn ?? "—" },
          { text: String(l.lateMinutes) },
          l.excused ? { text: "Excused", color: TEAL } : { text: "" },
        ])}
      />
      {r.penalties.length > 0 && (
        <View style={{ marginTop: 6 }}>
          <Table
            cols={[
              { title: "Month", width: "18%" },
              { title: "Action", width: "34%" },
              { title: "At late no.", width: "16%", align: "right" },
              { title: "Date", width: "17%" },
              { title: "Status", width: "15%" },
            ]}
            empty=""
            rows={r.penalties.map((p2) => [
              { text: fmtMonth(p2.month) },
              { text: penaltyLabel(p2) },
              { text: String(p2.lateCount) },
              { text: fmtDate(p2.triggerDate) },
              { text: titleCase(p2.status), color: p2.status === "applied" ? AMBER : MUTE },
            ])}
          />
        </View>
      )}

      <Text style={s.h2}>
        Work from home · {approvedWfh} approved
        {bundle.wfhAllowance != null ? ` (allowance ${bundle.wfhAllowance} a month)` : ""}
      </Text>
      <Table
        cols={[
          { title: "Date", width: "40%" },
          { title: "Status", width: "30%" },
          { title: "", width: "30%" },
        ]}
        empty="No work-from-home requests in this period."
        rows={r.wfh.map((w) => [
          { text: fmtDay(w.date) },
          { text: titleCase(w.status), color: w.status === "approved" ? TEAL : w.status === "rejected" ? RED : MUTE },
          { text: w.overQuota ? "Over allowance" : "" },
        ])}
      />

      <Text style={s.h2} break>Day-by-day attendance</Text>
      <Table
        cols={[
          { title: "Date", width: "20%" },
          { title: "Status", width: "22%" },
          { title: "In", width: "10%" },
          { title: "Out", width: "10%" },
          { title: "Hours", width: "10%", align: "right" },
          { title: "Notes", width: "28%" },
        ]}
        empty="No days in this period."
        rows={r.attendance.days.map((d) => {
          const notes = [
            d.isLate ? (excusedDates.has(d.date) ? "Late (excused)" : "Late") : "",
            r.leaveTypeByDate[d.date] ?? "",
            d.wfh ? "WFH" : "",
            d.autoClosed ? "Auto clock-out" : "",
          ].filter(Boolean).join(" · ");
          return [
            { text: fmtDay(d.date) },
            { text: STATUS_LABELS[d.statusCode] || "—", color: STATUS_COLOR[d.statusCode] },
            { text: d.firstIn ?? "" },
            { text: d.lastOut ?? (d.firstIn ? "—" : "") },
            { text: d.minutes > 0 ? hours(d.minutes) : "" },
            { text: notes, color: d.isLate && !excusedDates.has(d.date) ? AMBER : undefined },
          ];
        })}
      />

      <View style={s.footer} fixed>
        <Text style={s.footText}>
          Generated {new Date(bundle.generatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST · JambaHR
        </Text>
        <Text style={s.footText} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  );
}

function EmployeeReportPdf({ bundle }: { bundle: EmployeeReportBundle }) {
  return (
    <Document title={`Employee report ${bundle.from} to ${bundle.to}`} author="JambaHR">
      {bundle.reports.length === 0 ? (
        <Page size="A4" style={s.page}>
          <Text style={s.empty}>No employees in this selection.</Text>
        </Page>
      ) : (
        bundle.reports.map((r) => <EmployeeSection key={r.profile.id} r={r} bundle={bundle} />)
      )}
    </Document>
  );
}

export async function renderEmployeeReportPdf(bundle: EmployeeReportBundle): Promise<Buffer> {
  return renderToBuffer(<EmployeeReportPdf bundle={bundle} />);
}
