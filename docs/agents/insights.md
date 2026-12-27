# Insights analytics

> Covers: `/insights` tabs, charts, multi-org view. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Insights Module (`/insights`) — Business+ Analytics

The "Advanced analytics dashboard" the Business tier had always promised (`analytics` feature key in `plans.ts`). Shipped in 4 phases, 2026-06-12. Owner/admin only.

**Route group**: `/insights/*` with its own layout — deliberately distinct **dark slate canvas** (`bg-slate-950`, violet ambient glow), independent of the light dashboard theme. Gating in `src/app/insights/layout.tsx`: no user → `/sign-in`; non-admin → `/dashboard`; plan without `analytics` → `/dashboard/settings#billing`.

**Six tabs** (sticky glass `InsightsNav`): Overview (`/insights`), Workforce, Leave & Attendance (`/insights/leave`), Payroll (`/insights/payroll`), Hiring, Performance.

**Entry points**: violet "Insights" pill in the dashboard header (owner/admin + analytics plan, left of JambaGeo) and a violet gradient "Org Insights" banner under the admin stat cards (`showInsightsCard` flag in `getDashboardData`).

**Data layer** (`src/actions/insights.ts`): one action per tab, all guarded by `requireInsightsAccess()` (auth + isAdmin + analytics feature). Aggregation strategy is two-tier:
- **JS aggregation** over org-scoped rows for small tables (employees, leave_requests, reviews, applications, transitions, ot_records, payroll_entries ≤ ~6k rows) — fine at 10–500 employee SMB scale.
- **Postgres RPC** for `attendance_records` (~180k rows/yr at 500 emp): migration `059_insights_attendance_rollup.sql` adds `insights_attendance_monthly(p_org_id, p_from, p_to)`. Plain `LANGUAGE sql STABLE` (no SECURITY DEFINER — service-role caller bypasses RLS per gotcha #5).

**Module-gated tabs degrade, never hide**: Payroll tab without the payroll feature → upgrade card; Hiring without `jambahire_enabled` → enable hint (`data: null` from the action); attendance section when the org has attendance off → enable hint; when migration 059 isn't applied the RPC error renders a "run migration 059" provision hint (`attendance.available=false`) instead of crashing.

**Charts**: Recharts wrappers in `src/components/insights/charts.tsx` (TrendArea, TrendLine, SimpleBars, StackedBars w/ `grouped` mode, JoinLeaveBars, Donut, Sparkline), themed via `src/lib/insights/chart-theme.ts` (single source — palette, tooltip style, `formatINRCompact` L/Cr formatter). Every chart has a designed empty state. The hiring funnel is a hand-rolled CSS gradient funnel (recharts is weak there). `KpiCard` delta chips know metric semantics via `goodWhenUp` (rising attrition/cost = rose, rising headcount = emerald).

**Phase 4 features**: CSV export button on every `ChartCard` (`exportRows`/`exportName` props → client-side Blob download with UTF-8 BOM); "Print report" button + `@media print` rules in globals.css that flatten the dark canvas to a white report (`#insights-root` + `.insight-card` + `.print-hide` hooks); period-over-period deltas on Overview (headcount % YoY, attrition ±pt vs prior 12m, payroll % MoM, leave % vs prior 12m).

**Multi-org combined view** (shipped 2026-06-18): an owner/admin who owns/admins ≥2 orgs can combine analytics across them via the `?orgs=` multi-select (`OrgScopeSelect`) in the Insights nav — shown only when the caller has ≥2 eligible orgs (`getMyOrgs` filtered to owner/admin in `insights/layout.tsx`). URL-driven (shareable/bookmarkable); default with no `?orgs=` is active-org-only, so single-org users are visually unchanged. Security: `requireInsightsAccess(orgIds)` validates every requested id against the caller's owner/admin set via `resolveScopedOrgIds` (`src/lib/insights/org-scope.ts`) — a tampered `?orgs=` can never widen scope. Each action returns combined fields **plus** a flat `byOrg: ByOrg<…>` breakdown (`groupByOrg` in `src/lib/insights/by-org.ts`); pages render it under combined KPIs via `PerOrgSplit` (renders nothing for one org). Module-gated tabs (payroll/hiring + the attendance section) roll up only the orgs that have the feature and surface the rest as `excludedOrgs` notes; attendance loops the per-org RPC (migration 059) and merges. **Insights-only** — every other module stays strictly single-tenant (active org).

**Known caveats**:
- **No `terminated_at` column exists** — exit dates proxy from `updated_at` of `status='terminated'` rows (terminating is almost always the last write). Headcount trend / attrition / leavers are approximations; a dedicated column is the precision upgrade.
- Migration 059 must be applied via the Supabase SQL Editor (Windows, gotcha #4).
- `/insights/*` pages are NOT in the AI-assistant route registry (the integrity test only covers `/dashboard/*`); help articles for the module are a future nice-to-have.
