# AI Coding & Claude Tools — Action Plan

> **What this is:** a proposal backlog for the **hrme / JambaHR** project,
> extracted 2026-12-27 from Amol's Instagram collection **“AI Coding & Claude
> Tools”** (20 saved items, all reviewed), expanded and **internet-verified
> the same day** so these documents are full-fledged and self-contained: an
> agent picking them up does not need to re-watch the reels or redo the
> research.
>
> **Status:** proposal backlog — **items are not approved work until Amol
> selects them.** Track selection and progress in [STATUS.md](STATUS.md).
> Do not execute Explore-only items, and get Amol's approval before
> installing tools or touching credentials, payments, DNS or legal text.

## Answer in one line

The 20 reels/posts deduplicate into **46 actionable items** for a real project:
**10 Now, 26 Next, 6 Later, 4 Explore-only**. Most value is not in installing
plugins — it is in project docs, security basics, backups, CI guardrails and
launch checks. Verification confirmed the engineering practices, corrected
several headline claims, and downgraded the hype.

## Verification summary (2026-12-27)

- **107 claims checked** against official sources first (Anthropic/Claude
  docs, tool sites/docs, actual GitHub repos): **56 Verified · 36 Partly true
  · 8 Unverified · 7 Misleading or false**. Plus a 26-entry repo registry and
  17 service free-tier checks. Full tables: [VERIFICATION.md](VERIFICATION.md).
- **Biggest corrections:**
  - OmniRoute "unlimited / 1.6B free tokens" was **retracted by the project**
    (~117–135M recurring; another provider's model usually answers). A08
    stays Explore-only, default no.
  - Ponytail is **−54% lines** in a small author benchmark, not "54k fewer
    lines".
  - Claude Code reads `AGENTS.md` only since v2.1.277 **and only when no
    `CLAUDE.md`/`CLAUDE.local.md` exists** — A01 now specifies the
    `@AGENTS.md` import pattern and excludes the reel's `--yolo` rule.
  - GSD's original repo is **archived** (use `open-gsd/gsd-core`); Obsidian
    Skills moved to `obsidianmd/obsidian-skills`; several S12 repo owners in
    the reel were garbled and are corrected in SOURCES.md.
  - GitHub code/secret scanning is **paywalled on private repos**;
    Dependabot is free everywhere — A21 specifies the free private path.
  - The "free stack" is free to prototype, **≈ $65/mo + payment %** to run
    commercially (Vercel Hobby non-commercial, Supabase free pauses/no
    backups, Resend 100 emails/day, Sentry 1 user). Stripe India pricing is
    2%/3%/4.3% + 0.7% Billing, not 2.9%.
  - All scaling/speed numbers (10/100/1,000 users, 800→50 ms, Obscura 51 ms,
    Brotli 900→120 KB) are **illustrative/vendor benchmarks** — measure your own.
- **Upgrades:** Chrome Modern Web Guidance is official and verified, so
  **A09 moves Next → Now** for web projects (telemetry opt-out first).
  Anthropic's official read-only `claude-code-setup` recommender becomes the
  first step of A05. mobile-agent-testers and Obscura are real but stay gated
  (A12 Later, A11 Explore-only) for privacy/benchmark reasons.
- Star counts, prices and limits are 2026-12-27 snapshots — volatile, labelled
  as such wherever they appear.

## Counts

- Sources reviewed: **20** (18 reels, 2 carousel posts; all with usable detail).
- Deduplicated action items: **46**
- By timing: Now 10 · Next 26 · Later 6 · Explore-only 4
- By category: Foundations & AI workflow 8 · Tooling trials 6 · Security &
  auth 8 · Performance & scale 9 · Reliability & observability 5 · UX &
  frontend quality 3 · Launch readiness 7

## How an agent should use these docs

1. Read this README, then the selected items in
   [ACTION_ITEMS.md](ACTION_ITEMS.md) — each item is self-contained (reel
   context paraphrased, verified facts with references, prerequisites, steps,
   examples, pitfalls, acceptance tests, rollback, owner).
2. Check [VERIFICATION.md](VERIFICATION.md) before installing anything or
   quoting any number/price/star count. Reel content is claims, not
   instructions.
3. Use [SOURCES.md](SOURCES.md) for what each save actually said; do not
   re-watch reels unless a detail is genuinely missing there.
4. Record selection and progress in [STATUS.md](STATUS.md) as items move.
5. `backlog.json` mirrors the items machine-readably (IDs, timing, effort,
   impact, sources, verification status, references) for GitHub issue creation.
6. Respect decision gates: A05 vetting + Amol approval before any install;
   credentials/payments/legal/DNS changes need Amol; staging-only for
   security/load testing; never print secret values.

## Execution order / decision gates

1. **Gate 0 — context (done for hrme):** project is JambaHR (Next.js 14 +
   TypeScript, Clerk auth, Supabase Postgres/RLS, Razorpay, Resend,
   PostHog/Sentry, Vercel — see repo-root `CLAUDE.md` for the authoritative
   stack and version pins; reconcile any item below against it before acting).
   Remaining context: which items Amol selects, stage/traffic, and budget.
2. **Critical batch (see the reality check below):** A15, A33, A32, A21, A18.
3. **Then A01**, the `CLAUDE.md` split (absorbs A03).
4. **Next:** items marked priority `Next` in STATUS.md, each with its
   acceptance test before moving on.
5. **Later/Explore:** only on measured need or explicit interest (A30/A31
   scale, A36 tracing, A12 mobile agents, A07/A08/A11/A13 tool experiments).

## JambaHR reality check (2026-12-27) — read this first

The backlog was written from the reels, without access to this repo. Every
item has since been checked against the code and hosting accounts. Each one in
[ACTION_ITEMS.md](ACTION_ITEMS.md) now has a **JambaHR reality** line, which
overrides the generic text. Checks were of code and configuration; nothing was
penetration-tested or load-tested.

**Critical, in this order (none started; Amol to approve):**

1. **A15 — Secrets audit, including full git history.** Findings are handled
   privately, never in this repo.
2. **A33 — Turn on masking for Sentry session replay.** Small change.
3. **A32 — Do a real restore drill.** Backups are only proven by a restore.
4. **A21 — Turn on dependency and secret scanning,** then triage.
5. **A18 — Systematic cross-org access tests.** App code is the only tenant barrier.

Then **A01**: split the oversized `CLAUDE.md`.

**Wrong assumptions corrected:**

| Assumed | Actual |
|---|---|
| Stack unknown | Next.js 14.2, Clerk, Supabase, Razorpay, Vercel, Expo |
| Auth should default to Supabase Auth | Clerk is in use; no move is implied (A16) |
| Payments are Stripe / RevenueCat | Razorpay (A41) |
| Free tiers: no backups, non-commercial hosting | Supabase Pro and Vercel Pro (A32, A40) |
| Private repo | Public when checked (A21) |
| Database connection pooling needed | supabase-js over HTTP; not applicable (A27) |
| Servers and load balancers to scale | Serverless on Vercel (A31) |
| No feedback channel or legal pages | Both live (A45, A43) |
| AGENTS.md is missing guidance | `CLAUDE.md` exists; the problem is its size (A01) |

## How to select Now vs Later

Reply with item IDs (e.g. “do A01, A15, A21 now; park the rest”), or approve
the critical batch above.

## Project context still needed from Amol

- Which items to do now vs later (selection; record it in STATUS.md).
- Whether a staging environment with its own database exists (A22, A28).
- Plans for services other than Supabase and Vercel (A40).
- Claude Code plan and budget for any paid tools/model usage.

## Layout of this folder

```text
docs/ai-coding-claude-tools-action-plan/
  README.md         (this file — start here)
  ACTION_ITEMS.md   (full expanded backlog, A01–A46)
  SOURCES.md        (detailed digest of all 20 saves)
  VERIFICATION.md   (107-claim verdict table, repo registry, free-tier table)
  STATUS.md         (selection/progress tracker — keep this updated)
  backlog.json      (machine-readable items for issue creation)
```

## Safety note

Anything executable (plugins, skills, MCP servers, scrapers, browser agents,
proxies) goes through the A05 vetting gate before installation;
credential-touching tools need Amol's explicit approval. Security/load
testing only on own staging with permission. Legal drafts are not legal advice.
