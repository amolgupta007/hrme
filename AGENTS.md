# AGENTS.md — JambaHR

Shared instructions for every coding agent (Claude Code, Codex, Cursor, Copilot, Gemini and others).
Keep this file under 200 lines: it loads in every session. Detail lives in `docs/agents/`.

## What this is

JambaHR is a multi-tenant HR SaaS for Indian companies of 10–500 people: directory, attendance, leaves,
payroll, documents, reviews, training, hiring (JambaHire), field staff (JambaGeo), analytics.
Real companies clock in and get paid through it, so treat attendance, payroll and sign-in as critical.

## Before you change anything

1. Find the area in the index below and **read its file first**. It holds the rules and past failures for that code.
2. For a new feature, read its PRD in `docs/prds/` and flag where it differs from the real schema.
3. Client-specific setup is in `docs/clients/`.

| Working on | Read |
|---|---|
| Repo layout, stack, code patterns, commands, pending work | [overview](docs/agents/overview.md) |
| Next.js, build, Sentry, server/client boundary, blog | [platform](docs/agents/platform.md) |
| Schema, migrations, SQL | [database](docs/agents/database.md) |
| Sign-in, roles, active org, action guards, ownership | [auth](docs/agents/auth.md) |
| `apps/mobile`, `/api/mobile/*` | [mobile](docs/agents/mobile.md) |
| Attendance, shifts, roster, overtime, WFH, reminders, reports | [attendance](docs/agents/attendance.md) |
| Lateness, penalties, WhatsApp | [late-policy](docs/agents/late-policy.md) |
| Biometric devices, zones, `/iclock` | [biometric-devices](docs/agents/biometric-devices.md) |
| Leaves, comp-off, holidays | [leaves](docs/agents/leaves.md) |
| Payroll, payslips, tax, payouts | [payroll](docs/agents/payroll.md) |
| Offer letters, documents, e-acknowledgement | [documents](docs/agents/documents.md) |
| Announcements, dashboard, grievances, feedback, reviews, training, profile | [hr-modules](docs/agents/hr-modules.md) |
| JambaHire: jobs, pipeline, offers, referrals, Indeed | [hire](docs/agents/hire.md) |
| JambaGeo: leads, geofences, maps | [geo](docs/agents/geo.md) |
| Insights analytics | [insights](docs/agents/insights.md) |
| AI assistant, help articles | [assistant](docs/agents/assistant.md) |
| Plans, feature gates, Razorpay billing | [billing-and-plans](docs/agents/billing-and-plans.md) |
| Emails, cron jobs | [email-and-crons](docs/agents/email-and-crons.md) |
| LinkedIn social agent | [social-agent](docs/agents/social-agent.md) |
| A comment that cites "gotcha #N" | [gotchas](docs/agents/gotchas.md) |

## Layout and stack

- npm workspaces + Turborepo. `apps/web` (Next.js 14 App Router), `apps/mobile` (Expo), `packages/shared`
  (pure logic for both), `packages/supabase` (generated types), `packages/config`. Migrations: `supabase/migrations/`.
- Clerk for identity, Supabase Postgres for data and tenancy, Razorpay, Resend, Sentry, PostHog, Vercel.
- In area docs, `src/...` means `apps/web/src/...`.

## Commands (repo root)

```bash
npm run dev                # web on :3000
npm run dev:mobile         # Expo
npx turbo lint test        # what CI runs
npx turbo typecheck --filter=@jambahr/shared --filter=@jambahr/supabase --filter=mobile
cd apps/web && npx vitest run tests/payroll    # one area
cd apps/web && npm run embed:help              # after editing assistant help articles (needs keys)
```

`apps/web` typecheck has known errors and does not gate CI. Do not add new ones.

## Rules that apply everywhere

**Tenancy and security**
- The server uses the Supabase service-role client, which bypasses RLS. **Your `org_id` filter is the only tenant barrier.**
  Scope every read and write, and check that any id taken from input belongs to the caller's org before using or linking it.
- Every export from a `"use server"` file is a public endpoint. Start with `getCurrentUser()` and a role check.
  Helpers that touch secrets or personal data go in plain modules (#85).
- Never log, email or commit secrets, bank details, PAN, Aadhaar or salaries. This includes tests, docs and PR text.
- Mobile never gets a Supabase client. It goes through `/api/mobile/*`.

**Correctness**
- supabase-js returns errors, it does not throw. Check `error` on every call. A failed read must never look like "no data" (#102).
- Range queries stop at 1,000 rows. Paginate.
- Business dates are IST. Use the shared helpers, not raw `Date` day maths.
- Payroll, attendance and leave calculations live in `packages/shared` as pure functions. Do not re-derive them in UI or routes.
- Server components cannot pass functions to client components (#83) or import helpers from `"use client"` files (#78).
  Both pass the build and crash at request time.

**Changes**
- Next.js stays on 14.2.x (#2).
- Migrations are additive, numbered, and applied to the live database **before** the code that needs them. Applying one needs the owner's approval.
- New CHECK-constrained values (statuses, notification types) need a migration first.
- A new `/dashboard/*` page needs a route-registry entry and a help article (#61).
- Import email senders from `src/lib/resend.ts`; never hardcode them.

**Ask first:** sending real emails or messages, changing live data, applying migrations, rotating keys, billing, DNS, legal text,
installing third-party agent tools, major upgrades.

## Finishing work

1. Add or update tests. Tenant and payroll logic always needs one.
2. Run lint and tests. Report failures honestly.
3. Update the area file in `docs/agents/` if behaviour or a rule changed. A new trap gets the next gotcha number.
4. Add what shipped to `docs/changelog/`, not to this file.
5. Do not push to `main`; open a PR.

## Keeping these files healthy

- Put a fact in one place. This file: rules for every task. `docs/agents/`: how an area works now. `docs/changelog/`: history.
- `apps/web/tests/repo/agent-context.test.ts` fails CI if this file grows too long, a link breaks, or a gotcha number is lost.
- The backlog in `docs/ai-coding-claude-tools-action-plan/` is not approved work until Amol selects an item.
