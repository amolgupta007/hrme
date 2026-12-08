# Payroll Admin (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an owner/admin give a regular employee or manager full control of payroll (salaries, runs, payslips, payroll settings, bank accounts) without any other admin power.

**Architecture:** A nullable grant column `employees.payroll_access` sits beside the unchanged role. One pure function decides effective payroll power from role, grant and plan. One server-side helper (`requirePayrollManager`) replaces every `isAdmin` check in payroll code. Payroll settings get a Settings tab inside `/dashboard/payroll`, so `/dashboard/settings` stays admin-only.

**Tech Stack:** Next.js 14 server actions, Supabase (service role), Zod, Vitest with `tests/helpers/fake-supabase.ts`, npm workspaces (`@jambahr/shared`).

**Spec:** `docs/prds/payroll-admin-role.md` (approved 2026-12-07, decisions in §11)

## Global Constraints

- The user-facing name is **"Payroll Admin"**. Helper text: *"For your accountant or payroll person. Full access to payroll, nothing else."*
- Grant values: `payroll_access IN ('manage','view')`, nullable. Phase 1 only grants or reads `'manage'`. `'view'` exists in the CHECK for Phase 2 and must be treated as **no write access** everywhere.
- Owner/admin always have payroll `manage`; their grant column is ignored.
- Every payroll power requires the `payroll` plan feature: `hasFeature(plan, "payroll", customFeatures)`. Without it, the effective access is `null` for everyone.
- Only owner/admin can grant or revoke. Every change writes `payroll_audit_log` via `writePayrollAudit` (entity `"employee"`, action `"payroll_access_granted"` / `"payroll_access_revoked"`). A failed audit write fails the action.
- **Self-pay guard:** a Payroll Admin (non-owner/admin) can never change their **own** salary structure, salary revision, payroll entry or line items. The error copy is `"You can't change your own pay. Ask an owner or admin."` Owner/admin are not guarded.
- **Stays owner/admin only:** RazorpayX connect/disconnect/test/single-person toggle (`razorpayx-credentials.ts`), all of `disbursement.ts`, `pushOvertimeToPayroll` and `payContractors` (all Phase 2), every non-payroll action.
- `UserRole` and `ROLE_HIERARCHY` do not change.
- New helpers that read secrets or return PII are plain modules, never `"use server"` (CLAUDE.md gotcha #85).
- Existing tests mock `@/lib/current-user` with a 3-export factory (`getCurrentUser`, `isAdmin`, `isManagerOrAbove`). New code must not need any other export from `@/lib/current-user` to work under those mocks. Fixtures without `payrollGrant` must behave as `null`.
- The migration (127) is applied **before** the code deploys.
- Not in Phase 1 (deliberately): payroll emails to Payroll Admins (all are disbursement emails, Phase 2) and the dashboard Payroll card (PRD nice-to-have).

## Review Focus

1. **A manager with no grant calls a payroll action.** Expected: `Unauthorized`, exactly as today. Managers must not silently gain payroll because `requirePayrollManager` uses something rank-based. Pinned in Task 3 and Task 5.
2. **A Payroll Admin whose org drops to Growth.** Expected: every payroll action refuses and the Settings tab is gone, while the grant stays stored. Pinned in Task 1 and Task 3.
3. **A Payroll Admin edits a payroll entry or line item that belongs to themselves through a run** (not only via the salary editor). Expected: refused with the self-pay copy. Pinned in Task 5 (`updatePayrollEntry`, `addPayrollLineItem`, `removePayrollLineItem` resolve the entry's `employee_id`).
4. **A grant pointed at another org's employee id, a terminated employee, or an owner/admin.** Expected: `setPayrollAccess` refuses (not found / not eligible) and writes nothing. Pinned in Task 7.
5. **A `'view'` grant (only settable by SQL in Phase 1).** Expected: no write access and no admin tabs; it must not be treated as truthy "has access". Pinned in Task 1 and Task 3.

---

### Task 1: Pure payroll-access rules (shared)

**Files:**
- Create: `packages/shared/src/auth/payroll-access.ts`
- Test: `apps/web/tests/auth/payroll-access.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type PayrollGrant = "manage" | "view";
  export type PayrollAccess = "manage" | "view" | null;
  export function effectivePayrollAccess(input: { role: UserRole; grant: PayrollGrant | null | undefined; hasPayrollFeature: boolean }): PayrollAccess;
  export function canManagePayroll(access: PayrollAccess): boolean;   // access === "manage"
  export function canViewPayroll(access: PayrollAccess): boolean;     // "manage" | "view"
  export function isPayrollAdminOnly(input: { role: UserRole; access: PayrollAccess }): boolean; // manage via grant, not owner/admin
  export function blocksSelfPayEdit(input: { role: UserRole; access: PayrollAccess; actorEmployeeId: string | null; targetEmployeeId: string }): boolean;
  ```
  Import path: `@jambahr/shared/auth/payroll-access`.

- [ ] **Step 1: Write the failing tests**

  Table test for `effectivePayrollAccess`. Rows are (role, grant, feature) → expected:
  `owner,null,true→"manage"` · `admin,null,true→"manage"` · `admin,"view",true→"manage"` · `manager,null,true→null` · `employee,"manage",true→"manage"` · `manager,"manage",true→"manage"` · `employee,"view",true→"view"` · `employee,undefined,true→null` · `owner,null,false→null` · `employee,"manage",false→null`.
  Also check:
  - `canManagePayroll("view") === false` and `canViewPayroll("view") === true`.
  - `blocksSelfPayEdit({role:"employee",access:"manage",actorEmployeeId:"e1",targetEmployeeId:"e1"}) === true`; another target → `false`; `role:"admin"` with the same id → `false`.
  - `isPayrollAdminOnly({role:"admin",access:"manage"}) === false`; `{role:"employee",access:"manage"}` → `true`.

- [ ] **Step 2: Run to verify it fails**
  Run: `cd apps/web && npx vitest run tests/auth/payroll-access.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement the five functions** in `packages/shared/src/auth/payroll-access.ts`. Import `UserRole` from `../types`.

- [ ] **Step 4: Run to verify it passes.** Same command, PASS. Also `npx turbo typecheck --filter=@jambahr/shared`, which must be clean.

- [ ] **Step 5: Commit** `feat(payroll-admin): pure payroll access rules`

---

### Task 2: Migration 127, user context and mobile contract

**Files:**
- Create: `supabase/migrations/127_employees_payroll_access.sql`
- Modify: `packages/supabase/src/database.types.ts`: add the 3 columns to `employees` Row/Insert/Update in generator format (no CLI token, same as migration 109)
- Modify: `apps/web/src/lib/current-user.ts`: the select at line ~81 (`"id, role, first_name, employment_type, org_id, organizations!inner(...)"`) adds `payroll_access`. `UserContext` gains `payrollGrant: PayrollGrant | null` and `payrollAccess: PayrollAccess` (computed with `effectivePayrollAccess` using the same `hasFeature(plan,"payroll",customFeatures)`).
- Modify: `packages/shared/src/auth/types.ts`: `MobileMeResponse.payrollAccess: PayrollAccess`
- Modify: `apps/web/src/app/api/mobile/me/route.ts`: populate `payrollAccess` from the user context
- Test: `apps/web/tests/auth/membership-lookup.test.ts` (extend)

**Interfaces:**
- Consumes: Task 1 `effectivePayrollAccess`, `PayrollGrant`, `PayrollAccess`.
- Produces: `UserContext.payrollGrant`, `UserContext.payrollAccess`.

- [ ] **Step 1: Write the migration** exactly as in PRD §7.1 (column + `payroll_access_granted_by` + `payroll_access_granted_at` + partial index `idx_employees_payroll_access`). All `IF NOT EXISTS`.

- [ ] **Step 2: Write the failing test.** In `membership-lookup.test.ts`, add a case: a membership row with `role:"employee", payroll_access:"manage"` and an org on `plan:"business"` → `getCurrentUser()` resolves `payrollGrant === "manage"` and `payrollAccess === "manage"`. The same row on `plan:"growth"` → `payrollAccess === null`, `payrollGrant === "manage"`.

- [ ] **Step 3: Run to verify it fails.** `npx vitest run tests/auth/membership-lookup.test.ts`, FAIL.

- [ ] **Step 4: Implement** the select + context fields + mobile `payrollAccess`.

- [ ] **Step 5: Run** that test plus `tests/mobile/auth-resolver.test.ts`, both PASS. Then `npx turbo typecheck --filter=@jambahr/shared --filter=mobile`, clean.

- [ ] **Step 6: Apply migration 127 to the live HRme DB** via Supabase MCP `apply_migration` (name `127_employees_payroll_access`). Verify with `select column_name from information_schema.columns where table_name='employees' and column_name like 'payroll_access%'`, which should return 3 rows.

- [ ] **Step 7: Commit** `feat(payroll-admin): payroll_access column + user context`

---

### Task 3: The guard helper

**Files:**
- Create: `apps/web/src/lib/auth/require-payroll.ts` (plain module, no `"use server"`)
- Test: `apps/web/tests/auth/require-payroll.test.ts`

**Interfaces:**
- Consumes: `getCurrentUser` from `@/lib/current-user`; Task 1 functions; `hasFeature` from `@/config/plans`.
- Produces:
  ```ts
  type PayrollGuard =
    | { ok: true; user: UserContext; access: "manage" | "view" }
    | { ok: false; error: string };
  export async function requirePayrollManager(): Promise<PayrollGuard>;  // access must be "manage"
  export async function requirePayrollViewer(): Promise<PayrollGuard>;   // "manage" | "view"
  export function payrollAccessOf(user: Pick<UserContext,"role"|"plan"|"customFeatures"> & { payrollGrant?: PayrollGrant | null }): PayrollAccess;
  export function selfPayBlocked(user: UserContext, targetEmployeeId: string): string | null; // returns the self-pay error copy or null
  export const SELF_PAY_ERROR = "You can't change your own pay. Ask an owner or admin.";
  ```
  `payrollAccessOf` recomputes from role/grant/plan, **not** from `user.payrollAccess`, so existing test fixtures (which only set `role`) work. Error strings: no user → `"Not authenticated"`; feature off → `"Payroll is available on the Business plan"`; otherwise → `"Unauthorized"`.

- [ ] **Step 1: Write the failing tests.** Mock `@/lib/current-user` with the 3-export factory. Cases:
  - admin with no `payrollGrant` field on business → `ok:true`.
  - employee + `payrollGrant:"manage"` → ok.
  - manager with no grant → `{ok:false,error:"Unauthorized"}`.
  - employee + `"view"`: `requirePayrollManager` refused, `requirePayrollViewer` ok.
  - admin on growth → plan error.
  - null user → `"Not authenticated"`.
  - `selfPayBlocked` returns `SELF_PAY_ERROR` for a grant-holder's own id, `null` for an admin.

- [ ] **Step 2: Run, it fails.** `npx vitest run tests/auth/require-payroll.test.ts`

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run, it passes.**

- [ ] **Step 5: Commit** `feat(payroll-admin): requirePayrollManager guard`

---

### Task 4: Settings-side actions (engine config, salary editor, payslip setup)

**Files:**
- Modify: `apps/web/src/actions/payroll-config.ts`: delete local `requirePayrollAdmin` (line 42); every caller uses `requirePayrollManager()` (the read `getPayrollEngineView` uses `requirePayrollViewer()`). Each `revalidatePath(SETTINGS_PATH)` also revalidates `"/dashboard/payroll"`.
- Modify: `apps/web/src/actions/payroll-salary.ts`: delete local helper (line 29). `getSalaryEditorView` → viewer; `saveSalaryRevision`, `deleteSalaryRevision`, `setPayrollExclusion`, `savePayslipIds` → manager. `saveSalaryRevision` and `deleteSalaryRevision` call `selfPayBlocked(user, employeeId)` before any write (for delete, resolve the revision's `employee_id` first, scoped to `org_id`).
- Modify: `apps/web/src/actions/payslip-settings.ts`: delete local helper (line 26); `getPayslipDetails` viewer, `savePayslipDetails` / `uploadPayslipLogo` manager; also revalidate `"/dashboard/payroll"`.
- Modify: `apps/web/src/actions/payroll.ts`: only `getSalaryStructureConfig`, `upsertSalaryStructureConfig`, `previewConfigImpact` in this task (the rest is Task 5).
- Test: `apps/web/tests/payroll/payroll-admin-settings-guards.test.ts`

**Interfaces:**
- Consumes: Task 3 `requirePayrollManager`, `requirePayrollViewer`, `selfPayBlocked`.

- [ ] **Step 1: Write the failing tests** (fake Supabase, the `delete-run.test.ts` mocking pattern). For each of `savePayrollSettings`, `savePayslipDetails`, `upsertSalaryStructureConfig`:
  - a manager with no grant → `{success:false}` and the fake DB is unchanged.
  - an employee with `payrollGrant:"manage"` → `success:true`.
  
  Self-pay: a PA with `employeeId:"pa-1"` calling `saveSalaryRevision` for `employeeId:"pa-1"` → `error === SELF_PAY_ERROR`, no row written. For `"emp-2"` → success.

- [ ] **Step 2: Run, it fails.** `npx vitest run tests/payroll/payroll-admin-settings-guards.test.ts`
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it, plus the existing `tests/payroll` folder.** All PASS.
- [ ] **Step 5: Commit** `feat(payroll-admin): settings + salary editor accept Payroll Admins`

---

### Task 5: Runs, entries, structures and line items (`payroll.ts`)

**Files:**
- Modify: `apps/web/src/actions/payroll.ts`: replace all remaining `isAdmin(user.role)` guards.
  - **Viewer:** `getSalaryStructures`, `getPayrollRuns`, `getPayrollEntries`, `listPayrollLineItems`.
  - **Manager:** `upsertSalaryStructure`, `deleteSalaryStructure`, `recomputeAllSalaryStructures`, `createPayrollRun`, `calculatePayrollRun`, `processPayrollRun`, `reopenPayrollRun`, `sendPayslipEmail`, `markPayrollPaid`, `deletePayrollRun`, `updatePayrollEntry`, `addPayrollLineItem`, `removePayrollLineItem`.
  - **Unchanged:** `getMyCompensation`, `getMyEngineCompensation`, `getMyPayslips`.
  
  Self-pay guard on `upsertSalaryStructure` (input `employee_id`), `deleteSalaryStructure` (resolve the row's `employee_id`), and on `updatePayrollEntry` / `addPayrollLineItem` / `removePayrollLineItem`. For those three, resolve the entry's `employee_id` (`payroll_entries` by id + `org_id`; line item → its `payroll_entry_id` → entry).
- Modify: `apps/web/src/actions/late-policy.ts`: `overrideLateFlag` → `requirePayrollManager`.
- Test: `apps/web/tests/payroll/payroll-admin-run-guards.test.ts`

**Interfaces:**
- Consumes: Task 3.

- [ ] **Step 1: Write the failing tests:**
  - (a) A manager with no grant: `createPayrollRun("2026-11")` and `deletePayrollRun` → refused, DB unchanged.
  - (b) A PA: `deletePayrollRun` on a draft → success, and the audit row has `actor_employee_id` = the PA's employeeId.
  - (c) A PA: `updatePayrollEntry` on an entry whose `employee_id` is the PA → `SELF_PAY_ERROR`. On another employee's entry → not refused by the guard.
  - (d) A PA: `addPayrollLineItem` on their own entry → `SELF_PAY_ERROR`.
  - (e) A PA with a `"view"` grant: `getPayrollRuns` → success, `deletePayrollRun` → refused.
- [ ] **Step 2: Run, it fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it plus all of `tests/payroll` and `tests/attendance/late-ladder-flow.test.ts`.** PASS.
- [ ] **Step 5: Commit** `feat(payroll-admin): runs, entries and structures accept Payroll Admins`

---

### Task 6: Payslip viewing, bank accounts, penny-drop, plus the integrity test

**Files:**
- Modify: `apps/web/src/lib/payroll/payslip-data.ts:217`: rename the `canViewPayslip` viewer field `isAdmin` → `canViewAll`.
- Modify: `apps/web/src/actions/payslips.ts:27` and `apps/web/src/app/api/payroll/payslips/[entryId]/pdf/route.ts:22`: pass `canViewAll: canViewPayroll(payrollAccessOf(user))`.
- Modify: `apps/web/src/actions/employee-bank-accounts.ts`: `getEmployeeBankAccount`, `listAllBankAccounts` → viewer; `upsertEmployeeBankAccount`, `resyncBeneficiary`, `bulkSyncAllBeneficiaries` → manager. `getMyBankAccount` / `upsertMyBankAccount` / internal `syncBeneficiary` stay unchanged.
- Modify: `apps/web/src/actions/penny-drop.ts`: `verifyEmployeeBeneficiary` manager, `getCachedVerification` viewer.
- Create test: `apps/web/tests/payroll/payroll-admin-integrity.test.ts`
- Modify: any existing test that calls `canViewPayslip` with `{ isAdmin }` (grep `tests/` for it).

**Interfaces:**
- Consumes: Task 1 `canViewPayroll`, Task 3 `payrollAccessOf`, `requirePayrollManager/Viewer`.

- [ ] **Step 1: Write the failing integrity test.** It reads the source of `src/actions/payroll.ts`, `payroll-config.ts`, `payroll-salary.ts`, `payslip-settings.ts`, `payslips.ts`, `employee-bank-accounts.ts`, `penny-drop.ts`, and `src/app/api/payroll/**/route.ts`, and asserts none contains `isAdmin(`. A second test: `canViewPayslip({canViewAll:false, employeeId:"a"}, {employeeId:"a", runStatus:"draft"}) === false` (an employee never sees their own draft).
- [ ] **Step 2: Run, it fails** (bank/penny/payslip files still call `isAdmin(`).
- [ ] **Step 3: Implement the swaps.**
- [ ] **Step 4: Run** `npx vitest run tests/payroll tests/auth`. PASS.
- [ ] **Step 5: Commit** `feat(payroll-admin): payslips, bank accounts and integrity test`

---

### Task 7: Grant / revoke actions

**Files:**
- Create: `apps/web/src/actions/payroll-access.ts` (`"use server"`)
- Test: `apps/web/tests/payroll/payroll-access-actions.test.ts`

**Interfaces:**
- Consumes: `getCurrentUser`, `isAdmin`, `writePayrollAudit` (`src/lib/payroll/engine-config.ts:220`), `hasFeature`.
- Produces:
  ```ts
  export type PayrollAdminRow = { employeeId: string; name: string; email: string | null; role: "manager" | "employee"; grantedAt: string | null; grantedByName: string | null };
  export async function listPayrollAdmins(): Promise<ActionResult<PayrollAdminRow[]>>;          // owner/admin only
  export async function setPayrollAccess(employeeId: string, access: "manage" | null): Promise<ActionResult<void>>; // owner/admin only
  ```

Rules for `setPayrollAccess`:
- Caller is owner/admin and the plan has payroll.
- The target is in the caller's org and `status != 'terminated'`. Otherwise return `"Employee not found"`.
- A target with role owner/admin is refused with `"Owners and admins already have full payroll access"`.
- Same value as current → success, no write, no audit.
- Otherwise set `payroll_access`, `payroll_access_granted_by` (caller employeeId, or null on revoke) and `payroll_access_granted_at` (`now` or null). Then audit (entity `"employee"`, entity_id target, action granted/revoked, old/new value). If the audit write fails, return its error.
- `revalidatePath("/dashboard/payroll")` and `("/dashboard/employees")`.

- [ ] **Step 1: Write the failing tests:**
  - A PA calling `setPayrollAccess` → `Unauthorized`.
  - An admin granting an employee in the same org → column set, one audit row `payroll_access_granted`.
  - Revoke → column null, audit `payroll_access_revoked`.
  - Another org's id, or a terminated employee → `"Employee not found"`, DB unchanged.
  - An admin target → refused.
  - A repeat grant → no second audit row.
  - `listPayrollAdmins` returns only the granted, non-terminated rows of the caller's org.
- [ ] **Step 2: Run, it fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, it passes.**
- [ ] **Step 5: Commit** `feat(payroll-admin): grant and revoke actions`

---

### Task 8: UI (payroll page, Settings tab, Payroll Admins card, employee form, badge)

**Files:**
- Modify: `apps/web/src/app/dashboard/payroll/page.tsx`
  - Replace `adminUser` with `canManage = canManagePayroll(userCtx.payrollAccess)` for the salary, runs and config fetches.
  - Keep `getRazorpayXCredentials` gated on `isAdmin(userCtx.role)`, so a PA sees no Pay Now button (disbursement is Phase 2).
  - Pass `canManagePayroll`, `canManageAccess` (`= isAdmin(role)`) and the `PayrollSection` inputs (`activeConfig`, `history`, credentials).
- Modify: `apps/web/src/components/payroll/payroll-client.tsx`
  - Rename prop `isAdmin` → `canManagePayroll` (lines 52, 91, 106, 228, 234, 243).
  - Tabs when true: `["Salary Structures", "Payroll Runs", "Settings", "My Payslips", "My Compensation"]`.
  - The Settings tab renders `<PayrollSection … showRazorpayX={canManageAccess} />`, plus `<PayrollAdminsCard />` when `canManageAccess`.
- Modify: `apps/web/src/components/settings/payroll-section.tsx`: add prop `showRazorpayX: boolean` (default `true`) wrapping `<RazorpayXCard>`.
- Create: `apps/web/src/components/payroll/payroll-admins-card.tsx` (`"use client"`, self-loading via `listPayrollAdmins`)
  - Title "Payroll Admins", with the helper text from Global Constraints.
  - List rows: name, role, "granted by X on date", Remove button.
  - "Add payroll admin" button opens an employee picker (non-terminated `manager`/`employee` rows from the `employees` prop already loaded by the page) → `setPayrollAccess(id,"manage")`.
  - Toasts via `sonner`.
- Modify: `apps/web/src/components/dashboard/employee-form.tsx`
  - In edit mode, for owner/admin viewers on a payroll plan, when the target's role is `manager`/`employee`: add a "Payroll access" select (None / Payroll Admin) under Role.
  - On a successful save, if the value changed, call `setPayrollAccess`. Hide the select when Role is set to admin.
  - Needs the target row's `payroll_access`; `listEmployees` already selects `*`.
- Modify: `apps/web/src/components/layout/header.tsx` (or wherever the role chip renders; `grep -rn "role" src/components/layout/header.tsx`): show a "Payroll Admin" chip when `isPayrollAdminOnly`.
- Modify: `apps/web/src/components/settings/settings-content.tsx:348`: add one line under the Payroll section: "Payroll settings also live in Payroll → Settings, where Payroll Admins can edit them." Link to `/dashboard/payroll`.

No new unit tests: the server side is covered by Tasks 3–7.

- [ ] **Step 1: Implement the page + client prop rename + Settings tab.** Run `npx turbo build --filter=web`; it must succeed.
- [ ] **Step 2: Implement `PayrollAdminsCard`, the employee-form field, the header chip and the settings link.** Build again; it must succeed.
- [ ] **Step 3: Manual check on the test1 org** (`npm run dev`, use the `run` skill for screenshots):
  - **(a) As admin:** grant a non-admin from Payroll → Settings → Payroll Admins.
  - **(b) As that user:** the Payroll sidebar shows 5 tabs; the Settings tab shows the ratio config + engine + payslip details, with no RazorpayX card and no Payroll Admins card. `/dashboard/settings` redirects to `/dashboard`. `/dashboard/employees` shows no add/edit.
  - **(c) As that user:** run a month end to end (create → calculate → process → open payslip PDF → mark paid). Editing their own salary shows the self-pay toast.
  - **(d) As admin:** revoke. The user's tabs drop back to My Compensation / My Payslips.
- [ ] **Step 4: Commit** `feat(payroll-admin): payroll settings tab, Payroll Admins card, employee form field`

---

### Task 9: Help article, docs, changelog

**Files:**
- Create: `apps/web/src/lib/assistant/help/articles/payroll_admin_access.md`
  - Frontmatter `id: payroll_admin_access`, `route_key: payroll_admin_access`.
  - Numbered steps: Payroll → Settings → Payroll Admins → Add payroll admin. Mention the employee-dialog alternative and what Payroll Admins cannot do.
- Modify: `apps/web/src/lib/assistant/route-registry.ts`: add `payroll_admin_access` → `/dashboard/payroll`.
- Modify: `apps/web/tests/assistant/help-loader.test.ts`: bump the `toBe(N)` article count by 1.
- Modify: `CLAUDE.md`
  - Server action guards table: payroll actions → "admin or Payroll Admin".
  - RBAC section: one paragraph on `payroll_access`.
  - New short section "Payroll Admin (shipped …)" pointing at the PRD and this plan.
- Create: `docs/changelog/2026-12-07_payroll-admin.md`: PR, commits, migration 127, how it was verified.

- [ ] **Step 1: Write the article + registry entry + count bump.** Run `npx vitest run tests/assistant`; PASS.
- [ ] **Step 2: Update CLAUDE.md and the changelog.**
- [ ] **Step 3: Final gate.** From the repo root, run `npm run lint && npm run test && npx turbo typecheck --filter=@jambahr/shared --filter=mobile && npx turbo build --filter=web`. All must pass. (Web typecheck is advisory per gotcha #3; check you added no new errors in touched files.)
- [ ] **Step 4: Commit** `docs(payroll-admin): help article, CLAUDE.md, changelog`
- [ ] **Post-merge (production):** run `npm run embed:help` so the assistant learns the new article.
