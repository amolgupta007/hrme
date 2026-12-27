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
2. **First batch (below):** secrets, AGENTS.md, stack inventory, backups,
   CI scanning, support channel. No new paid tools.
3. **Then Now remainder:** A02 PRD, A03 architecture, A05 vetting process,
   A09 Modern Web Guidance trial (web only).
4. **Next:** security hardening (A16–A20, A22), performance measured in order
   (A23 → A24/A25 → A26/A27 → A28), reliability (A33–A35), launch (A41–A44,
   A46). Each with its acceptance test before moving on.
5. **Later/Explore:** only on measured need or explicit interest (A30/A31
   scale, A36 tracing, A12 mobile agents, A07/A08/A11/A13 tool experiments).

## Recommended first batch (do these first)

- **A15 — Audit secrets: keys server-only, nothing committed** (S, ~1–2h, H)
- **A01 — Create AGENTS.md as the agent onboarding doc** (S, ~1–2h, H)
- **A40 — Inventory the stack, services and free-tier limits; remove duplicates** (S, ~1–2h, M)
- **A32 — Verify automated backups and do a restore drill** (S, ~1–3h, H)
- **A21 — Add CI security scanning (deps, code, secrets)** (S, ~1–2h, H)
- **A45 — Add support/feedback and bug-report channel** (S, ~0.5–1h, M)

Estimated total: **~5.5–11 hours** depending on what the audits find.

## What a concrete 90-minute sprint would actually contain

Travel/Leh ideas are not part of this — separate thread. A 90-minute sprint
does not build a whole app and does not install 30 plugins. Assuming the repo
is connected and the project is named:

1. **0–10 min — Scope:** confirm repo, branch, one outcome; check app runs/tests pass.
2. **10–35 min — AGENTS.md (A01):** draft from the real repo, with the verified
   `@AGENTS.md` import pattern; verify loading via `/context all`.
3. **35–60 min — Secrets + auth quick audit (A15/A18):** scan for committed/
   client-exposed secrets (redacted findings), list auth endpoints and
   cross-user access risks as issues.
4. **60–80 min — One guardrail (A21):** Dependabot + secret scanning in CI
   (free private-repo path), or fix the single highest audit finding if small.
5. **80–90 min — Verify + hand back:** run tests, open a PR, list next 3 issues.

**Deliverable:** one reviewable PR plus a prioritised issue list. Without repo
access, the same 90 minutes is docs-only: PRD outline (A02) + stack inventory
(A40) + first-batch selection.

## How to select Now vs Later

Reply with item IDs (e.g. “do A01, A15, A21 now; park the rest”), or approve
the recommended first batch.

## Project context still needed from Amol

- Which items to do now vs later (selection; record it in STATUS.md).
- Stage/traffic and data sensitivity at current scale; existing tests/CI
  state and service accounts/plans (A40 inventory will pin this down).
- Claude Code plan and budget for any paid tools/model usage.
- Target regions/users for legal/consent (A43) and payments (A41) items.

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
