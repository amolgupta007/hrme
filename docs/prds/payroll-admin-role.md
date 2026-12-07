# PRD — Payroll Admin ("Accountant") access

**Status:** Draft for review · **Date:** 2026-12-07 · **Tier:** Business (needs the `payroll` feature)
**Author:** Claude Code (planning only, no code yet)

---

## 1. Problem

Today only **owner** and **admin** can touch payroll. In our customers (10–500 staff), payroll is usually run by an **accountant**. That might be an in-house accounts person or an outside CA firm. These customers must choose between two bad options:

1. **Make the accountant an admin.** The accountant can then add or terminate employees, approve leave, change attendance rules, see grievances, change billing and manage hiring. That is far more than they need.
2. **Keep them out.** The owner or HR keys salaries in by hand from the accountant's spreadsheet. This was how the Medialoop payroll setup actually worked in Oct 2026.

We need a way to give someone **all of payroll and nothing else**.

## 2. Goals / non-goals

**Goals**
- A person can be given full control of payroll: salaries, runs, payslips, payroll settings, statutory rules and payslip setup. They get no other admin power.
- Owner and admin can grant and revoke it at any time. Every grant and revoke is audited.
- The person keeps their normal employee experience: own leave, attendance and payslip.
- One permission check is used everywhere (web actions, page gates, PDF routes, later mobile). It replaces the ~40 `isAdmin(...)` checks scattered through the payroll code.

**Non-goals (v1)**
- A general custom-roles / permission-builder system. We build one well-scoped grant and shape it so more can follow.
- Hiding salaries from regular admins ("salary confidentiality"). This is listed as Phase 3.
- Mobile payroll-admin screens. Mobile has no admin payroll UI today.

## 3. Naming

User-facing name: **Payroll Admin**, with the helper text *"For your accountant or payroll person. Full access to payroll, nothing else."*
- "Accountant" describes the person, not the power. Some customers give this to an HR-payroll executive or an outside CA.
- "Payroll Admin" reads correctly next to "Admin" in the role dropdown.
- Internal name: `payroll_access = 'manage'`.

(Open question Q1: if you prefer "Accountant" in the UI, change only the label. Nothing else in this PRD depends on the name.)

## 4. Key design decision — a *grant*, not a fifth role

### What the code does today
- `UserRole = "owner" | "admin" | "manager" | "employee"`. It is enforced by `employees.role` CHECK in `001_initial_schema.sql`.
- `ROLE_HIERARCHY` is a **linear rank** (`packages/shared/src/types.ts`): owner 4 > admin 3 > manager 2 > employee 1. `hasPermission(role, required)` compares ranks, and ~30 files rely on it (`isManagerOrAbove`, `hasPermission(role, "admin")`, sidebar `requiredRole`).

### Why a new `accountant` role value is wrong
"Accountant" doesn't belong anywhere on that rank:
- At rank 2 or above, it inherits manager powers: approving leave, WFH and overtime, Team Today, the roster.
- At rank 1, every `hasPermission`/`isAdmin` check would need a special case.
- And it is a different kind of power. An accountant may *also* be a line manager (Finance head with 3 reports). A single role value can't say "manager **and** payroll".

### Decision
Keep `employees.role` exactly as is (the base role). Add a separate, orthogonal grant:

```
employees.payroll_access  TEXT NULL  CHECK (payroll_access IN ('manage','view'))
```

| Base role | `payroll_access` | Effective payroll power |
|---|---|---|
| owner / admin | (ignored) | **manage** (today's behaviour, unchanged) |
| manager / employee | `NULL` | none (own payslip + own compensation only, as today) |
| manager / employee | `'manage'` | **full payroll** (this PRD) |
| manager / employee | `'view'` | read-only payroll (Phase 2, auditors / outside CA review) |

In the UI the employee dialog shows **Role** and **Payroll access** as two fields. To the customer it still reads as "this person is our Payroll Admin".

This leaves room for more grants later (e.g. `hiring_access`, `attendance_access`) without touching the rank.

## 5. Permission matrix

"PA" = employee/manager with `payroll_access='manage'`.

### 5.1 Payroll module (`/dashboard/payroll`)

| Capability | Today | PA (v1) | Notes |
|---|---|---|---|
| View all salary structures / revisions | admin | ✅ | `getSalaryStructures`, `getSalaryEditorView` |
| Add / edit / delete salary structure or dated revision | admin | ✅ | `upsertSalaryStructure`, `saveSalaryRevision`, `deleteSalaryRevision`, `recomputeAllSalaryStructures` — **not for their own row** (§6.2) |
| Payroll exclusion, UAN / PF / ESIC numbers | admin | ✅ | `setPayrollExclusion`, `savePayslipIds` |
| Create / calculate / process & lock run | admin | ✅ | `createPayrollRun`, `calculatePayrollRun`, `processPayrollRun` |
| Reopen a processed run (reason required) | admin | ✅ | `reopenPayrollRun` — already audited |
| Delete a draft run | admin | ✅ | `deletePayrollRun` |
| Edit entry (LOP days, late-penalty days), add / remove line items (bonus etc.) | admin | ✅ | `updatePayrollEntry`, `add/removePayrollLineItem` — not their own entry (§6.2) |
| Mark paid (manual) | admin | ✅ | `markPayrollPaid` |
| View / download / email any payslip | admin | ✅ | `getPayslipView`, `/api/payroll/payslips/[id]/pdf`, `sendPayslipEmail` |
| Override "bonus-ineligible" late flag | admin | ✅ | `overrideLateFlag` — a payroll decision shown on the payroll badge |
| Push approved overtime to payroll | admin | ✅ | `pushOvertimeToPayroll` (Phase 2; approving OT itself stays manager/admin) |

### 5.2 Payroll settings

| Capability | Today | PA (v1) |
|---|---|---|
| Salary ratio config (Basic %, HRA %, gratuity %) | admin | ✅ `upsertSalaryStructureConfig`, `previewConfigImpact` |
| Engine settings, components, statutory rule overrides | admin | ✅ `savePayrollSettings`, `savePayrollComponents`, `saveOrgRule`, `deleteOrgRule` |
| Pay slip details + logo, org PAN / TAN / PF / ESI codes, address | admin | ✅ `savePayslipDetails`, `uploadPayslipLogo` |

### 5.3 Bank accounts and disbursement (RazorpayX)

| Capability | Today | PA |
|---|---|---|
| View / edit employee bank accounts (decrypted, audited) | admin | ✅ v1 — needed to fix failed payouts. Every read already logs `bank_account_read`. |
| Penny-drop verify, re-sync beneficiaries | admin | ✅ v1 |
| Pre-flight, initiate disbursement (maker) | admin | ✅ Phase 2 |
| Approve disbursement (checker) | admin | ✅ Phase 2 — maker ≠ checker still enforced; PA counts as an eligible checker |
| **Connect / disconnect RazorpayX keys, toggle single-person approval** | admin | ❌ **stays owner/admin.** This moves money control; the business owner decides it. |

### 5.4 Things a PA explicitly does **not** get
Add / edit / terminate employees · change roles · approve leave, WFH or regularisation (unless they're a manager by base role) · attendance settings, shifts, late-policy setup, excusing late days · documents, reviews, training, announcements admin · JambaHire · grievances inbox · billing / plan · ownership transfer · the rest of `/dashboard/settings` · Insights (Phase 2 adds the Payroll tab only) · granting payroll access to anyone.

## 6. Rules and edge cases

1. **Grant / revoke**: owner or admin only. A PA can never grant it, including to themselves. Writes `payroll_audit_log` (`action='payroll_access_granted' | 'revoked'`, actor, target).
2. **Self-pay guard (segregation of duties)**: a PA **cannot change their own salary structure, revision, entry or line items**, or approve a disbursement batch that pays them, when another payroll-capable person exists. Owner/admin must do those. They *can* see their own row, as every employee can. Owner/admin keep today's behaviour (no self-guard) to avoid locking out single-owner orgs. Q4 asks whether admins should get it too.
3. **Plan downgrade** (Business → Growth): the grant stays stored but has no effect, because the payroll feature is off. Upgrading again restores it.
4. **Base role changes**: promoting a PA to admin makes `payroll_access` redundant. Leave the column alone; demoting back restores PA. Terminating them ends access, since the membership is gone (`getCurrentUser` filters terminated rows).
5. **Multi-org**: the grant is per `employees` row, so per org. The active-org model already scopes it. An outside CA who works for 3 client orgs gets 3 rows, one grant each.
6. **Seat count**: the PA is an `employees` row, so it counts toward `max_employees` and appears in the directory. That is fine for an in-house accountant. For an outside CA, see §9 Phase 2 "external member".
7. **Payroll inclusion**: an in-house PA is paid like anyone else. An outside CA should be `payroll_excluded=true` (reason "External accountant"), which the Phase 2 external flag sets automatically.
8. **Notifications**: emails that today go to "org admins" about payroll events also go to PAs. These are the disbursement checker email in `initiateDisbursement`, payout-failure alerts and payslip-delivery failures. Non-payroll admin emails do not.

## 7. Architecture

### 7.1 Data (migration `127_employees_payroll_access.sql`)
```sql
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS payroll_access TEXT
    CHECK (payroll_access IN ('manage','view')),
  ADD COLUMN IF NOT EXISTS payroll_access_granted_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payroll_access_granted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_employees_payroll_access
  ON employees(org_id) WHERE payroll_access IS NOT NULL;
```
Additive and nullable, so code and migration can deploy in either order. Still apply it first, per the house rule. `payroll_audit_log` is reused, so no new table. No RLS change: policies are advisory and the service role bypasses them (gotcha #5).

### 7.2 One permission source (pure, shared)
`packages/shared/src/auth/payroll-access.ts` (plain module, used by web and later mobile):
```ts
export type PayrollAccess = "manage" | "view" | null;
export function effectivePayrollAccess(role: UserRole, grant: PayrollAccess, hasPayrollFeature: boolean): PayrollAccess
export function canManagePayroll(ctx): boolean   // owner/admin or grant='manage', and feature on
export function canViewPayroll(ctx): boolean     // manage or 'view'
export function canEditOwnPayData(ctx, targetEmployeeId, otherManagersExist): boolean
```
`getCurrentUser()` adds `payrollAccess: PayrollAccess`. This is computed once, from the same `employees` row it already loads, so there is no extra query.

### 7.3 Guard consolidation (the bulk of the work)
`src/lib/auth/require-payroll.ts` (plain module, **not** `"use server"`; gotcha #85):
```ts
export async function requirePayrollManager(opts?: { orgIdHint?: string })
  → { user } | { error: "Unauthorized" }
export async function requirePayrollViewer(...)
```
It replaces:

| File | Today | Change |
|---|---|---|
| `src/actions/payroll.ts` | 20 inline `isAdmin(user.role)` | → `requirePayrollManager` (reads → `requirePayrollViewer`) |
| `src/actions/payroll-config.ts`, `payroll-salary.ts`, `payslip-settings.ts` | 3 duplicate local `requirePayrollAdmin()` | delete; import the shared one |
| `src/actions/payslips.ts`, `src/app/api/payroll/payslips/[entryId]/pdf/route.ts` | `canViewPayslip({ isAdmin })` | pass `canViewPayroll(user)` |
| `src/actions/employee-bank-accounts.ts` | 5 × `isAdmin` on the admin-side functions | → `requirePayrollManager` (self-service functions unchanged) |
| `src/actions/disbursement.ts` | 5 × `isAdmin` | → `requirePayrollManager` (Phase 2) |
| `src/actions/penny-drop.ts` | admin | → `requirePayrollManager` |
| `src/actions/late-policy.ts` → `overrideLateFlag` | admin | → `requirePayrollManager` (other late-policy actions unchanged) |
| `src/actions/overtime.ts` → `pushOvertimeToPayroll` | admin | → `requirePayrollManager` (Phase 2) |
| `src/actions/razorpayx-credentials.ts` | admin | **unchanged** |

**Lint guard:** add an ESLint rule, or a vitest grep test like the route-registry integrity test. It fails if `src/actions/payroll*.ts`, `payslip*.ts` or `disbursement.ts` call `isAdmin(` directly, so new payroll actions can't drift back.

### 7.4 Pages and navigation
- **`/dashboard/payroll`**: currently passes `isAdmin={adminUser}` (`page.tsx:29`) to toggle the admin tabs. Change to `canManage={canManagePayroll(user)}` and rename the prop through `payroll-client.tsx`. The sidebar entry already shows for every role on Business, so no nav change is needed.
- **Payroll settings move to a "Settings" tab inside `/dashboard/payroll`.** Today they live in `/dashboard/settings`, which redirects every non-admin *before fetching* (`settings/page.tsx:45`, RBAC hardening 2026-07-16). Opening that page to PAs would mean section-by-section gating of a page that is deliberately admin-only. Instead, the payroll tab renders the same components (ratio config, engine settings/components/statutory, pay slip details, read-only RazorpayX status). `/dashboard/settings` keeps a "Payroll" section that links to the new tab, so there is one place to edit.
- **Payroll Admins card** in that tab (owner/admin only): lists current PAs, with "Add payroll admin" (pick an employee) and "Remove".
- **Employees → Add/Edit dialog**: new "Payroll access" select (None / Payroll Admin), shown only to owner/admin on Business plans. `updateEmployee` handles it, keeps the existing owner-preservation rule, and audits changes.
- **Dashboard**: a PA whose base role is employee sees the employee dashboard plus one "Payroll" card: the current month's run status and a link. Nice-to-have, Phase 1 if cheap.
- **Header badge**: "Payroll Admin" chip next to the role in the avatar menu, so the person knows why they see more.

### 7.5 Mobile / BFF
Add `payrollAccess` to `MobileMeResponse` (`@jambahr/shared/auth/types`) now, so the contract is stable. No mobile screens. `/api/mobile/payslips` keeps its own-entry-only IDOR guard, with no change.

### 7.6 AI assistant
New help article `payroll_admin_access.md` ("How do I give my accountant access to payroll?") plus a route-registry entry. Bump the help-loader count and run `npm run embed:help` after merge.

## 8. Testing
- **Pure unit tests:** `effectivePayrollAccess` / `canManagePayroll` / `canEditOwnPayData`, covering role × grant × plan × self-target.
- **Guard tests:** for every action in the §7.3 table, check three cases. Employee without grant → `Unauthorized`; PA → allowed; manager without grant → `Unauthorized` (regression: managers must not gain payroll).
- **Negative tests:** a PA calling `addEmployee`, `approveLeave`, `connectRazorpayX`, `updateOrgProfile` or `initiateOwnershipTransfer` → `Unauthorized`. A PA editing their own revision → blocked.
- **Lint/integrity test** from §7.3.
- **Manual e2e on test1:** grant PA to a non-admin, run a full month (structure → calculate → process → payslip PDF → email → mark paid), confirm the sidebar and settings stay employee-level.

## 9. Phasing

| Phase | Scope |
|---|---|
| **1 (MVP)** | Migration 127 · shared permission helpers · `getCurrentUser.payrollAccess` · guard swap across payroll, payroll-config, payroll-salary, payslip-settings, payslips, PDF route, bank accounts, penny-drop, `overrideLateFlag` · payroll Settings tab + Payroll Admins card · employee-dialog field · self-pay guard · audit · emails include PAs · lint test · help article |
| **2** | Disbursement maker/checker for PAs · `pushOvertimeToPayroll` · `payroll_access='view'` (read-only auditor: every write button hidden and server-blocked) · Insights **Payroll tab only** for PAs · **external member** (`employees.member_type = 'external'`): excluded from headcount/seat limit, directory, attendance, leave, reminders and payroll, so an outside CA can log in without being "staff" |
| **3** | **Salary confidentiality**: `organizations.settings.payroll.restricted = true` lets the owner remove payroll power from regular admins, so only owner + PAs see salaries. This is the "HR shouldn't see the CEO's salary" ask. Needs a separate audit of every place admins read salary (Insights payroll, employee reports, assistant). |

## 10. Divergences from current docs/code to fix alongside
- `CLAUDE.md` "Server action guards" table and RBAC section list payroll as admin-only. Update both when Phase 1 ships.
- Three copies of `requirePayrollAdmin()` exist (`payroll-config.ts:42`, `payroll-salary.ts:29`, `payslip-settings.ts:26`). Phase 1 consolidates them.
- Disbursement "notify checker admins" (`disbursement.ts:344`) selects org admins by role. It must use the new "payroll managers" list.
- RLS policies on payroll tables check `org_role IN ('org:owner','org:admin')` (Clerk-JWT pattern, advisory). If JWT→RLS is ever wired, they need a `payroll_access` clause. Note it, no change now.

## 11. Open questions
1. **Name:** "Payroll Admin" (recommended) or "Accountant"?
2. **Outside CA firms:** is the Phase 2 external-member flag enough, or is it needed in Phase 1 (i.e. is your first customer's accountant external)?
3. **Contractor payouts** (`payContractors`): should PAs run these too? Recommended **yes in Phase 2**, since it's the same RazorpayX money path.
4. **Self-pay guard for admins too?** Recommended no for v1, because single-owner orgs would lock themselves out.
5. **Salary confidentiality (Phase 3):** is any customer asking for it now? It changes the priority.
