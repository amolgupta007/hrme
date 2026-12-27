# Project overview

> Covers: what the product is, tech stack, repo layout, code patterns, commands, pending work. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## What is this project?

JambaHR is an all-in-one HR management SaaS platform for small and medium businesses (10–500 employees). Handles employee directory, leave management, performance reviews, training & compliance, document storage, payroll, and ATS — all through a single web portal.

**Target customer**: Business owners / decision-makers at companies with 10–500 employees.
**Two user types**: Admins (company owners/HR) and Employees (self-serve).

## Feature Specs (PRDs)

Feature specs live in `/docs/prds/`. Always read the relevant PRD before planning a feature, and flag any divergence between the PRD's assumed data model and the actual schema. The PRD describes the target; inspect the real codebase and reconcile.

Mobile PRDs live in `/docs/prds/mobile/` and are future-state specs; always inspect `apps/web` and the real schema for divergence before implementing. Known divergence record: `docs/prds/mobile/01A-MIGRATION-PLAN.md` §1 (notably: there is NO Clerk-JWT→Supabase RLS path — mobile uses the BFF approach per its Decision Record).

## AI Coding & Claude Tools Action Plan (backlog)

`docs/ai-coding-claude-tools-action-plan/` holds a verified proposal backlog
(46 items, A01–A46) extracted from saved Instagram reels/posts. Start with its
`README.md`; track selection/progress in its `STATUS.md`. Each item's "JambaHR reality" line overrides its generic text. Items are not
approved work until Amol selects them — do not execute Explore-only items or
install tools without his approval.

## Tech Stack

| Layer | Tool |
|-------|------|
| Framework | Next.js 14 (App Router), TypeScript strict |
| Styling | Tailwind CSS 3.4 + Radix UI + CVA + tailwind-merge |
| Auth | Clerk (user identity / sessions / phone-OTP only — **Clerk Organizations decoupled** 2026-06-18; multi-tenancy lives in Supabase `organizations` + `employees`) |
| Database | Supabase (Postgres + RLS) |
| Payments | Razorpay (INR, per-employee pricing) |
| Email | Resend + React Email |
| Analytics / Errors | PostHog + Sentry |
| Hosting | Vercel (bom1 region), Cloudflare DNS |

### Critical version pins
- Next.js **14.2.x** — do NOT upgrade to 15/16
- `eslint-config-next` pinned to **14.2.15** (matches ESLint 8)
- `@react-email/render` + `@react-email/components` must be in `serverComponentsExternalPackages` in `next.config.js` — Vercel build crashes otherwise
- `@anthropic-ai/sdk` (^0.80.0) — AI JD generation in JambaHire
- `gray-matter`, `remark`, `remark-html`, `remark-gfm` — blog markdown system
- `tailwindcss-typography` — required for blog `prose` classes
- Supabase CLI does NOT support global npm install on Windows — use the SQL Editor in the Supabase Dashboard instead

## Project Structure

**Monorepo since 2026-07-05 (Mobile PRD-01 Phase B):** Turborepo + npm workspaces. The Next.js app moved to **`apps/web`** (Vercel Root Directory = `apps/web`). `docs/`, `supabase/` (migrations), and `CLAUDE.md` stay at the repo root. `.env.local` lives in **`apps/web/.env.local`**. `apps/mobile` (Expo) landed in Phase C (2026-07-05).

```
jambahr/  (repo root)
├── apps/web/             # the entire Next.js app — src/, public/, tests/, scripts/,
│                         #   eslint-rules/, next.config.js, vercel.json (19 crons), sentry configs
├── apps/mobile/          # Expo SDK 57 + expo-router + NativeWind shell (Phase C, 2026-07-05):
│                         #   Clerk sign-in → BFF /api/mobile/* (Bearer + X-Org-Id) — NO direct
│                         #   Supabase from mobile, ever. Tokens from @jambahr/config/tokens.
├── packages/shared/      # @jambahr/shared — pure types/schemas/compute (web + mobile):
│                         #   attendance compute (week-off, lateness, daily-attendance, pair-punches,
│                         #   shift-time, attribute-date, ot, overtime-types, late-penalty-bands),
│                         #   payroll (ctc, line-items, late-penalty), phone, plans, format, types
├── packages/supabase/    # @jambahr/supabase — generated Database types (db:generate writes here)
├── packages/config/      # @jambahr/config — tsconfig base
├── turbo.json / package.json (workspaces) / .github/workflows/ci.yml (lint+test+typecheck gate)
```

**Extraction shims:** every module moved to `packages/*` left a one-line `export * from "@jambahr/…"` shim at its old `apps/web/src/...` path, so `@/lib/...`/`@/types/...`/`@/config/plans` imports still work. New code may import `@jambahr/shared/...` directly. `cn()` stays web-only in `@/lib/utils`.

Layout of `apps/web/src/` (paths below are relative to `apps/web/`):

```
src/
├── app/
│   ├── layout.tsx / globals.css / global-error.tsx
│   ├── page.tsx                    # Marketing landing page
│   ├── (auth)/sign-in, sign-up
│   ├── onboarding/page.tsx
│   ├── blog/[slug]/page.tsx        # SSG markdown blog
│   ├── careers/[slug]/page.tsx     # Public job listings (no auth)
│   ├── offers/[token]/page.tsx     # Candidate accept/decline (no auth)
│   ├── hire/                       # JambaHire ATS (Business tier, layout + 6 pages)
│   ├── insights/                   # Analytics module (Business tier, dark canvas, layout + 6 tabs)
│   ├── api/webhooks/clerk|razorpay|stripe
│   ├── api/cron/doc-reminders|onboarding-nudges
│   └── dashboard/                  # All protected pages
│       ├── layout.tsx (sidebar + header)
│       ├── employees, leaves, documents, reviews, training
│       ├── objectives, announcements, directory, profile
│       ├── payroll, attendance, grievances, settings
├── actions/                        # ALL mutations as Server Actions
│   employees, leaves, documents, reviews, objectives, training
│   settings, billing, dashboard, announcements, notifications
│   attendance, grievances, hire
├── components/
│   ├── ui/                         # button, card, badge
│   ├── layout/                     # sidebar, header, upgrade-gate, posthog-provider
│   ├── dashboard/ leaves/ documents/ reviews/ objectives/ training/
│   ├── announcements/ attendance/ grievances/ settings/
│   ├── hire/                       # 12 files (hire-nav, jobs, candidates, pipeline, interviews, offers, etc.)
│   ├── insights/                   # insights-nav, kpi-card, chart-card, charts (recharts wrappers), csv/print buttons
│   └── emails/                     # React Email templates (leave-request, leave-status, offer-letter,
│                                   #   founder-alert, welcome, onboarding-nudge, upgrade-push, doc-reminder, payment-failed)
├── config/navigation.ts, plans.ts
├── lib/
│   ├── utils.ts                    # cn(), formatDate(), formatCurrency(), getInitials()
│   ├── current-user.ts             # getCurrentUser() → { orgId, clerkUserId, role, employeeId, plan, jambaHireEnabled, attendanceEnabled, grievancesEnabled }
│   ├── razorpay.ts / resend.ts / blog.ts / calendar.ts
│   └── supabase/client.ts, server.ts, index.ts
├── content/blog/                   # Markdown posts (title, excerpt, date, author, category, readTime)
├── middleware.ts
└── types/database.types.ts, index.ts
supabase/migrations/001_initial_schema.sql
scripts/seed-payroll-demo.sql, seed-jambahire-demo.sql, fix-salary-structures-columns.sql
public/Jamba.png (favicon + Razorpay logo), pitchdeck.html
```

## Key Architecture Patterns

### Server Action pattern
```typescript
"use server";
import { getCurrentUser, isAdmin } from "@/lib/current-user";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function doSomething(data): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };
  if (!isAdmin(user.role)) return { success: false, error: "Unauthorized" };
  // Zod validate → CRUD via admin Supabase client → revalidatePath()
}
```

### ActionResult pattern
```typescript
type ActionResult<T = void> = { success: true; data: T } | { success: false; error: string };
```

### Plan gating pattern (page level)
```typescript
const user = await getCurrentUser();
if (!hasFeature(user?.plan ?? "starter", "feature-name")) {
  return <UpgradeGate feature="Feature Name" requiredPlan="growth" currentPlan={plan} />;
}
```

### Component pattern
- Server page → fetch data + role + plan → pass to client wrapper
- Client wrapper receives `role: UserRole` prop, conditionally renders admin UI
- Use `hasPermission(role, "admin")` from `@/types` for UI guards
- `sonner` for toasts, `lucide-react` for all icons

### Design tokens
Primary: teal `172 50% 36%`. Accent: warm orange `32 95% 52%`. Use CSS variables (`bg-primary`, `text-muted-foreground`). Tailwind utilities only — no custom CSS except `globals.css`.

## Development Commands

```bash
# From the repo root (all via turbo):
npm run dev                                   # turbo dev (web on :3000)
npm run build / test / lint / typecheck
npx turbo build --filter=web                  # scope to one workspace
npx turbo typecheck --filter=@jambahr/shared  # packages are strictly typechecked
                                              # (apps/web typecheck is advisory — ~129 known
                                              #  errors, gotcha #3. Was ~454; a types regen on
                                              #  2026-09-09 cleared most of the never-errors,
                                              #  which were stale generated types, not code.)
npx turbo dev|typecheck|lint --filter=mobile  # mobile (Expo) — strictly typechecked, CI-gated

# From apps/web (app-specific scripts):
npm run db:generate   # Regenerate Supabase types → packages/supabase/src/database.types.ts
npm run db:push       # Push migrations (needs CLI; supabase/ stays at repo root)
npm run embed:help    # tsx --env-file=.env.local (env lives in apps/web/.env.local)
```

Mobile env lives in `apps/mobile/.env` (untracked; var **names** documented in
`apps/mobile/README.md` — never commit real values or an `.env.example`).

## Client references + changelog

- **Per-client setup** (org ids, live settings, who's excluded from what, emails sent, open data issues): `docs/clients/<client>.md`. Start with `docs/clients/medialoop.md`.
- **What shipped when, and why:** `docs/changelog/` (e.g. `2026-09-29_to_2026-10-02.md`). Each entry carries its PR, commit, migration and how it was verified.

## Pending Work

### ❌ Not yet built
- **Blog SEO articles** — more posts in `src/content/blog/` (ESI, gratuity, HR software comparison)
- **Marketing** — SoftwareSuggest, Capterra, G2, Techjockey listings; LinkedIn company page; Google Ads
- **Phase 4 AI** (Business tier): semantic search (pgvector), smart review summaries, attrition risk
- **JambaHire**: onboarding workflows (post-hire)
- **Training LMS Auto-Sync** (shown as Coming Soon): Coursera, LinkedIn Learning, TalentLMS
- **Per-org workday-hours per day-of-week** (e.g., Sat = 5h) — current attendance setting is a single value
- **Auto-closed attendance badge** on history rows in the UI (data is there via `auto_closed`, not yet rendered)
- **Email notification to employee on auto-closed shift** (intentionally deferred)

### ❌ Infrastructure
- Background jobs (Trigger.dev or Inngest) for compliance alerts

## Demo Org — test1

15-person org for Amol Gupta (`amolgupta007@gmail.com`). Departments: Engineering, Marketing, Sales, Operations, HR. Full seed data across all modules including payroll (Maharashtra/metro, ₹12–36 LPA by role), JambaHire (4 jobs, 10 candidates, full pipeline, 3 interviews, 2 offers), and JambaGeo (4 geofences, 12 leads across all 6 stages, 2 sample visits).

Seed scripts: `scripts/seed-payroll-demo.sql`, `scripts/seed-jambahire-demo.sql`, `scripts/seed-jambageo-demo.sql`
