# Auth, roles and active org

> Covers: Clerk, org membership, RBAC, server-action guards, ownership transfer, sign-in. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Authentication & Authorization

### Clerk — identity only (Organizations decoupled 2026-06-18)
- Production instance on `jambahr.com`. **Clerk Organizations are NO LONGER used** (dropped because per-org membership was capped at 20 with an expensive add-on tier). Clerk supplies `userId` + sessions + sign-in/up UI + `<UserButton>` + email auth + phone-OTP only. `auth().orgId` is never read anywhere.
- Roles: `owner` | `admin` | `manager` | `employee` (see `src/types/index.ts`)
- `ROLE_HIERARCHY` + `hasPermission()` in types

### Multi-tenancy & active-org model (Option 0 — `src/lib/auth/active-org.ts`)
- An org membership = a non-terminated `employees` row linking `clerk_user_id` → `org_id` + `role`. **One login can belong to many orgs.**
- Active org = the org named by the signed cookie `jambahr_active_org` **iff** the caller has a membership in it; otherwise the first membership by `employees.created_at ASC`. `resolveActiveOrg(memberships, cookieOrgId)` is the pure resolver. The cookie is only a hint — `getCurrentUser` re-validates it against real membership every request, so a tampered cookie can't reach a non-member org. Cookie is `httpOnly`/`secure`/`sameSite=lax`/1yr.
- `getMyOrgs()` + `switchActiveOrg(orgId)` (`src/actions/active-org.ts`) power the **top-left org switcher** (`src/components/layout/org-switcher.tsx`, mounted in `Header`) + "Create organization" dialog (`create-org-dialog.tsx`).
- `createOrganization({ name, ...legal })` (`src/actions/organizations.ts`) is the single org-creation path (onboarding + create-additional-org): inserts the org row with **no `clerk_org_id`**, seeds owner `employees` row + leave policies + holidays (from `src/config/onboarding-seed.ts`) + onboarding steps, records legal acceptance, fires founder+welcome emails best-effort, sets the active cookie. The old client-side Clerk `createOrganization` + `syncOrgToSupabase` are gone.
- **Invitations are our own Resend emails** (`AccountSetupEmail`), not Clerk org invitations. Admin adds an email/phone employee → Resend "set up your account" email → on first sign-in `getCurrentUser`'s email/phone auto-link backfills `clerk_user_id` onto the row (this is how an invitee "joins"). Phone-only employees are provisioned directly (`provisionPhoneOnlyUser` now makes **no** Clerk org-membership call — that was the quota bug). All `createOrganizationInvitation`/`revokeOrganizationInvitation` removed.
- Clerk webhook (`api/webhooks/clerk/route.ts`) now handles **only** `user.created` (log) + `user.updated` (name/avatar sync). All `organization.*` / `organizationMembership.*` cases removed.
- `organizations.clerk_org_id` column is **vestigial** (kept, unused; drop later). No table queries resolve tenancy by it anymore — every action resolves the internal org id via `getCurrentUser()`.

### Route protection (`middleware.ts`)
Public: `/`, `/sign-in(.*)`, `/sign-up(.*)`, `/api/webhooks(.*)`, `/api/cron(.*)`, `/blog(.*)`, `/careers(.*)`, `/offers(.*)`, `/apply/r(.*)`, `/pricing`, `/api/attendance/punch`, `/sitemap.xml`, `/robots.txt`, `/privacy`, `/terms`

> `/api/cron(.*)` is exempted from Clerk so Vercel-Cron requests reach the route handlers — each handler still enforces `Bearer ${CRON_SECRET}`. Before this exemption (added 2026-05-09), Clerk silently rewrote cron requests to `/_not-found` and ALL crons failed silently. `/apply/r(.*)` is exempted to support the public referral apply flow.

### RBAC — `src/lib/current-user.ts`
- `getCurrentUser()` → `{ orgId, clerkUserId, role, employeeId, plan, jambaHireEnabled, attendanceEnabled, grievancesEnabled }`
- `isAdmin(role)` → owner | admin
- `isManagerOrAbove(role)` → owner | admin | manager
- Resolution: loads ALL `employees` rows for the `clerk_user_id` (joined to organizations), resolves the active org via the cookie, returns that org's role. If zero memberships exist it runs the email→phone auto-link once, then returns **`null`** (signed-in but org-less → dashboard layout redirects to `/onboarding`). The old synthetic-`admin` fallback was removed (2026-06-18) — a missing employee row no longer silently grants admin.

### Dual reporting managers (shipped 2026-07-16)
Employees support TWO reporting managers (`employees.reporting_manager_2_id`, migration `101`), with permanently equal powers — not temporary delegation. Relationship helpers live in `src/lib/managers.ts` (`managerIdsOf`, `isManagerOfEmployee`, `getDirectReportIds`) — always use them rather than re-deriving the relationship. Either manager sees the employee's pending objectives (list/count widened; approve/reject guards were already org-wide role-gated and stayed unchanged) and can submit the shared manager review (`reviews.manager_review_submitted_by` audits who actually submitted). Manager scope for attendance/punch approvals = department-head members ∪ direct reports (`getManagerScopedEmployeeIds`). Leave request emails route to the employee's manager(s)-of-record + owner/admins, falling back to the all-manager blast when no manager is set.

### Server action guards (security layer)
| Action | Required Role |
|--------|--------------|
| addEmployee, updateEmployee, terminateEmployee | admin |
| uploadDocument, deleteDocument | admin |
| approveLeave, rejectLeave | manager+ |
| createReviewCycle, deleteReviewCycle | admin |
| createCourse, updateCourse, deleteCourse, enrollEmployees | admin |
| updateOrgProfile, addLeavePolicy, updateLeavePolicy, deleteLeavePolicy | admin |
| createAnnouncement, updateAnnouncement, deleteAnnouncement, pinAnnouncement | admin |
| updateGrievanceStatus, getGrievanceStats, listGrievances (all) | admin |
| requestLeave (for someone else) | self always; manager for direct reports; admin for anyone (org-membership of target verified) |
| All payroll actions + `/api/payroll/*` (except RazorpayX/disbursement, OT push, contractor pay) | admin **or Payroll Admin** (`requirePayrollManager`, `src/lib/auth/require-payroll.ts`) |

**RBAC hardening (2026-07-16/17, commits `a5705fa`..`078224c`):** `/dashboard/settings` redirects non-admins before fetching anything (matches sidebar `requiredRole: "admin"`); `getOrgProfile` is admin-only; `bootstrapDefaultShiftIfMissing` is no longer exported from the `"use server"` file (was a browser-callable cross-tenant write); reporting-manager dropdowns list only manager/admin/owner roles; **`updateEmployee` preserves `role='owner'` on the target row** — the edit dialog has no Owner option and previously demoted any edited owner to admin (de-owned 4 live orgs before being caught; all restored). Ownership changes only via the Transfer Ownership flow. Employee/Directory search is null-safe on `email` (phone-only staff crashed both pages).

**Payroll access (`employees.payroll_access`, shipped 2026-12-08, migration 127):** nullable `'manage'|'view'` grant, independent of `role` (UserRole/ROLE_HIERARCHY unchanged). Owner/admin always have payroll manage; `'view'` = no write access (Phase 2). Needs the `payroll` plan feature. Only owner/admin grant/revoke. See "Payroll Admin" below.

### Transfer ownership (shipped 2026-06-19)
- **`ownership_transfers` table** added by migration `069_ownership_transfers.sql`. Columns: `org_id`, `from_employee_id`, `to_email`, `to_phone`, `to_employee_id`, `token` (UNIQUE), `status` (`pending`/`accepted`/`cancelled`/`expired`), `expires_at` (14 days), `created_placeholder` (bool — true when initiate created a brand-new placeholder employee row; gates cleanup). Partial UNIQUE index on `(org_id) WHERE status = 'pending'` enforces one pending transfer per org. Migration **applied to live DB 2026-06-19** (version `20260619104834`).
- **Owner-only initiate** (`isOwner` guard in `src/types/index.ts`): Settings → "Transfer ownership" section calls `initiateOwnershipTransfer({ email?, phone?, name? })` (`src/actions/ownership.ts`). Blocks self-transfer and double-pending. Finds or creates a placeholder `employees` row for the invitee (role `'admin'`, status `'active'`) if no matching member exists; sends `OwnershipTransferEmail` via `NOREPLY_EMAIL_FROM`. `cancelOwnershipTransfer` and `resendOwnershipTransfer` are also owner-only; cancel cleans up the placeholder it created, resend re-sends the email reusing the **same** token (does NOT regenerate it).
- **Claim page** at `/transfer/[token]` — **auth-protected** (NOT public; absent from middleware public matcher). Clerk auto-link makes the invitee an org member first (existing `getCurrentUser` email/phone backfill). Invitee calls `getOwnershipTransferByToken(token)` to render the T&C acceptance UI, then `acceptOwnershipTransfer(token)` or `declineOwnershipTransfer(token)`.
- **Claim actions are Clerk-identity scoped, not active-org scoped**: `auth()` email/phone + token are the sole identity check (`identityMatches` in `src/lib/ownership/transitions.ts`) — a tampered active-org cookie cannot widen access.
- **`acceptOwnershipTransfer`** atomically: flips invitee `employees.role` to `'owner'`; flips current-owner `employees.role` to `'admin'`; sets transfer `status = 'accepted'`; re-stamps org legal (`terms_accepted_at`, `privacy_policy_accepted_at`, `policy_version_accepted = LATEST_POLICY_VERSION`); sends `OwnershipTransferredEmail` to both parties.
- **v1 limitation**: while a transfer is pending, the new-owner placeholder is a real `employees` row (status `'active'`, role `'admin'`) so it appears in the employee directory and counts toward headcount / the `max_employees` seat limit until accept/cancel/decline/expire (one row per pending transfer; cleaned up automatically on resolve).
- **Placeholder cleanup**: on cancel, decline, or expiry — if the transfer's `created_placeholder` flag is true AND the invitee's `employees` row still has no `clerk_user_id` linked, that placeholder row is deleted to avoid orphan rows. Gating on `created_placeholder` (not a role/`clerk_user_id` heuristic) prevents deleting a real reused admin who simply hasn't signed in yet.
- **Expiry cron** `/api/cron/ownership-transfer-expiry` (`30 4 * * *` UTC = 10:00 IST): flips `pending` transfers past `expires_at` to `expired` and cleans up unlinked placeholder employees.
- Pure guards (`canAccept`, `canCancel`, `identityMatches`, `isExpired`) in `src/lib/ownership/transitions.ts`. All mutations in `src/actions/ownership.ts`.

## Ids from the browser and shared logins (2026-12-27)

- **Ids from input:** call `checkOrgRefs(sb, orgId, [{ table, ids, label }])` from `src/lib/auth/org-refs.ts` before using or storing an employee, department, location, job, application, candidate or course id. It returns an error message or `null` (#103).
- **Adding a sign-in email or phone:** `syncEmployeeAuthIdentifiers` creates a new login with both, but only adds a missing one to an existing login when the row is already linked **and** `loginBelongsOnlyTo` says no unrelated company uses that login. Otherwise it links and leaves the login alone; the person adds the other identifier from their own account page (#104).
- **Matching a person to a record:** use `verifiedIdentifiers(clerkUser)`. Never fall back to an unverified email or phone.
- **Cron routes:** start with `isCronRequest(req)` from `src/lib/auth/cron-auth.ts`. It refuses everyone when `CRON_SECRET` is unset.
- **Tests:** `tests/repo/server-action-guards.test.ts` fails when an exported action checks nobody; `tests/tenancy/cross-org-actions.test.ts` calls actions with another company's ids. Add a case for each new action that takes an id.

## Sign-in options + set-password prompt (shipped 2026-10-01, PR #51 `7f8cee6`)

- **Why staff only used email codes:** `syncEmployeeAuthIdentifiers` / `provisionPhoneOnlyUser` create Clerk users with `skipPasswordRequirement: true`, so nobody has a password until they set one.
- **Phone OTP IS enabled on prod.** Read `user_settings.attributes.phone_number.used_for_first_factor`, not `enabled` (which only means "collected at sign-up"). On the sign-in card, phone sign-in sits behind the **Use phone** link.
- **What's shipped:**
  - `SetPasswordBanner` on the dashboard when `user.passwordEnabled` is false. Dismissible; snoozed 30 days per device via `localStorage` (`src/lib/auth/sign-in-options.ts`).
  - Avatar menu → **Set or change password** → `/account/security` (`src/app/account/[[...rest]]`, Clerk `UserProfile` with path routing). Outside `/dashboard` on purpose (account-level), and middleware-protected.
- **Account-setup email:**
  - Rows that already have `clerk_user_id` (added with a phone) are sent to `/sign-in`; `/sign-up` would fail with "email taken".
  - Email-only invitees still go to `/sign-up` (PR #39 reason).
- **Prod Clerk:** `delete_self` is **off** (2026-10-01), so employees can't delete their own login from the account page.
- **Bulk "how to sign in" email:** `components/emails/sign-in-options.tsx` + `scripts/send-sign-in-options.tsx`. Preview by default; `--send` sends; needs only `RESEND_API_KEY`.
- **Not built:** mobile parity (password / forgot password / phone fallback on the app sign-in screen).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#33** **Employee page visibility**: Sidebar requires `manager`+ role. Route itself is not middleware-blocked.
- **#34** **RBAC fallback**: If lookup by `clerk_user_id` misses, `getCurrentUser()` retries by **email** within the same org (filters out terminated rows), back-fills `clerk_user_id` synchronously, and returns that role. Only if no employee row matches at all does it default to `admin` (org creator). This fixes the historical race where the dashboard rendered the admin sidebar to a freshly-invited employee until Clerk's `organizationMembership.created` webhook caught up. See `src/lib/current-user.ts`.
- **#102** **A membership lookup that FAILED must never read as "no membership"** (2026-09-26 outage). `getCurrentUser`'s `loadMemberships()` used to destructure only `{ data }` and return `data ?? []`, so an unreachable Supabase made every signed-in user — owners included — look org-less: `null` context → `/onboarding` → **"No workspace found for this account"**, i.e. the app reported permanent data loss for a transient outage. Both `loadMemberships` and `getOrgContext` now throw `MembershipLookupError` (exported from `src/lib/current-user.ts`, with `isMembershipLookupError`) on a query error; `null` still means genuinely org-less. `dashboard/layout.tsx` + `onboarding/page.tsx` catch it and render `components/layout/workspace-unavailable.tsx`; all 26 `/api/mobile/*` routes go through `resolveMobileUser` (`src/lib/mobile/auth.ts`) which answers **503 `service_unavailable`** instead of 403 `no_membership`. `resolveMobileUser` checks the error by `name`, NOT by importing `isMembershipLookupError` — 16 route tests mock `@/lib/current-user` with a 3-export factory and importing another binding breaks all of them. Any new "user has no X" branch should ask whether it can also be reached by a failed read. **Diagnosing a project-level DB outage:** `GET /rest/v1/` with no apikey returns 401 in ~0.3s and `/storage/v1/version` returns 200 (gateway healthy) while any real `/rest/v1/<table>` query hangs ~20s → **522**. Recovery arc seen: 522 → 521 → 503 → 200. Kong answering instantly + PostgREST timing out = the database, not the network, keys or code.
- **#103** **A foreign key proves a row exists, not whose it is**: an id from the browser must pass `checkOrgRefs` before it is used or stored as a link. An update scoped by `org_id` that matches no rows returns **no error**, so code after it still runs: check that the row was found first.
- **#104** **One login can open several companies**: never add an email or phone to a login that an unrelated company also uses, or that was only found by matching. Go through `syncEmployeeAuthIdentifiers` with `mayAttach` from `loginBelongsOnlyTo`.
