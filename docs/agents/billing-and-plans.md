# Plans and Razorpay billing

> Covers: feature gating and subscriptions. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Plan-Based Feature Gating

**`src/config/plans.ts`**: `OrgPlan = "starter" | "growth" | "business"`, `hasFeature(plan, feature)`

| Feature | Starter | Growth | Business |
|---------|---------|--------|----------|
| Directory, Leave, Announcements | ✅ | ✅ | ✅ |
| Documents, Reviews, Objectives, Training, Hiring JD | ❌ | ✅ | ✅ |
| Payroll, Analytics, API, Full AI Suite, Full Hiring (ATS) | ❌ | ❌ | ✅ |

### How gating works
1. `getCurrentUser()` returns `plan`
2. Each locked page: `if (!hasFeature(plan, "feature")) return <UpgradeGate />`
3. Sidebar shows `Lock` icon on plan-restricted items
4. `UpgradeGate` links to `/dashboard/settings#billing`

## Billing — Razorpay

Flow: User clicks Upgrade → `createSubscription(planKey)` → Razorpay checkout modal → webhook → update `organizations.plan`

**Webhook** (`/api/webhooks/razorpay`): HMAC-verified. `subscription.activated` → upgrade plan. `subscription.cancelled/completed` → downgrade to starter.

| Plan | Price | Max Employees |
|------|-------|---------------|
| Starter | Free | 10 |
| Growth | ₹500/employee/month | 200 |
| Business | ₹800/employee/month | 500 |

Configured in `src/lib/razorpay.ts` (billing) and `src/config/plans.ts` (feature flags).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#8** **Razorpay `stripe_*` columns**: `organizations.stripe_customer_id` / `stripe_subscription_id` reused for Razorpay — no schema change.
- **#9** **Razorpay checkout script**: Loaded dynamically via `loadRazorpayScript()` in `billing-section.tsx` to avoid SSR issues.
