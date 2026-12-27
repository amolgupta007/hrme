# Action Items — AI Coding & Claude Tools (expanded, internet-verified 2026-12-27)

46 deduplicated items from 20 sources. Timing: **Now 10 · Next 26 · Later 6 ·
Explore-only 4** (A09 upgraded to Now after verification — see
[VERIFICATION.md](VERIFICATION.md)). Effort: S ≈ under half a day, M ≈ half a
day to ~2 days, L ≈ multi-day. Select by ID.

This document is self-contained: each item states what the reel(s) said
(paraphrased), what internet verification found with reference links,
prerequisites, implementation steps an agent can follow without the reel,
example commands/config (labelled examples — adapt to the JambaHR stack in
`CLAUDE.md`), pitfalls, acceptance tests, and rollback. Source digests:
[SOURCES.md](SOURCES.md). Claim-by-claim verdicts: [VERIFICATION.md](VERIFICATION.md).

**Standing rules for whoever executes this backlog**
- The project is JambaHR: Next.js 14.2, Clerk, Supabase, Razorpay, Resend,
  Sentry, PostHog, Vercel, Expo mobile app. The original text was written
  without repo access. Where it conflicts with an item's **JambaHR reality**
  line, that line wins. Its priority also replaces the generic Timing.
- Nothing here authorises installing third-party code. Every plugin/skill/MCP
  server/proxy goes through A05 vetting and Amol's approval first.
- Reel numbers (users, ms, %, stars) are illustrative unless VERIFICATION.md
  says otherwise. Measure on your own staging.
- Never print secret values; never test/load-test production or third parties
  without explicit permission.

## Foundations & AI workflow

### A01 — Create AGENTS.md as the agent onboarding doc
- **Timing:** Now · **Effort:** S (~1–2h) · **Impact:** H · **Sources:** S16, S01
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. `CLAUDE.md` already does this job but is ~186 KB / 1,446 lines, against a <200-line target. The work is a split, not a new file: see the reworked steps below.
- **Context:** S16 says add four docs before prompting so the agent stops
  guessing; AGENTS.md is the onboarding/rules file read every session, pointing
  at PRD/ARCHITECTURE/DESIGN_SYSTEM, with commands and ask-before-breaking
  rules. S01's Meta-engineer video similarly stresses a concise instruction
  file and plan-first work. ⚠️ S16's template contains a `--yolo` rule — excluded.
- **Verified facts:** Claude Code reads `AGENTS.md` natively since v2.1.277
  **only if no `CLAUDE.md`/`.claude/CLAUDE.md`/`CLAUDE.local.md`** exists in the
  working directory or above; if both exist only CLAUDE.md loads. Adding a
  personal `CLAUDE.local.md` silently disables AGENTS.md. Robust pattern:
  short `CLAUDE.md` whose first line is `@AGENTS.md`, or set `/config` →
  Project instructions → `claude-md-and-agents-md`. Keep files < ~200 lines;
  imports don't save context; instruction files are context, not enforcement
  (hooks/permissions enforce). PRD/DESIGN/ARCHITECTURE never auto-load.
  Refs: https://code.claude.com/docs/en/memory ·
  https://code.claude.com/docs/en/features-overview
- **Prerequisites:** repo access; real run/test/build commands verified by running them.
- **Steps (reworked for JambaHR):** 1) `AGENTS.md` at the root, under 200
  lines: what the product is, commands, version pins, the rules that apply to
  every task (org scoping, server-action guards, no secrets or helpers
  exported from `"use server"`, migrations before code), and an index of
  "working on X → read `docs/agents/X.md`". 2) `CLAUDE.md` becomes
  `@AGENTS.md` plus a few Claude-only notes. 3) Move each module section,
  **with its own gotchas**, to one file in `docs/agents/` (payroll,
  attendance, auth, mobile, hire, geo, assistant, documents …). 4) Add short
  `.claude/rules/<area>.md` files with `paths:` that load when Claude opens
  matching code and say to read the matching `docs/agents/` file. 5) Move
  shipped-history detail to `docs/changelog/`. 6) Put rules that must never
  break into tests, lint, hooks or permissions. 7) Add a CI check on file size
  and dead links. Move text verbatim first; trim in a later PR.
- **Example:** `.claude/rules/payroll.md` with
  `paths: ["apps/web/src/lib/payroll/**", "packages/shared/src/payroll/**"]`.
- **Pitfalls:** wrong commands mislead every future session; >200 lines hurts
  adherence; symlink instead of import breaks Edit/Write and Windows clones.
- **Acceptance/test:** every old gotcha is findable in exactly one new file;
  a fresh session asked about payroll opens the payroll doc unprompted; it states how to run/test and where
  code belongs without extra prompting; `/context all` lists the memory files.
- **Rollback:** delete/revert the files; no runtime effect.
- **Risk/deps:** depends on repo truth; wrong docs are worse than none.
- **Owner:** Agent drafts once repo connected; Amol confirms commands/rules.

### A02 — Write PRD.md (what, who, success metrics)
- **Timing:** Now · **Effort:** M (~2–3h) · **Impact:** H · **Sources:** S16
- **JambaHR reality (checked 2026-12-27):** **In place** · priority **Park**. `PRODUCT.md` plus per-feature PRDs in `docs/prds/` cover this. No single PRD.md needed.
- **Context:** S16's PRD example (portfolio-site builder) covers overview,
  target users, core features, success metrics (users, time-to-create,
  satisfaction). Purpose: scope boundary so agents don't invent features.
- **Verified facts:** PRD.md does not auto-load in Claude Code; it works only
  when AGENTS.md/CLAUDE.md points agents to read it (A01). No external claim
  to verify beyond that mechanism. Ref: https://code.claude.com/docs/en/memory
- **Prerequisites:** Amol's product intent — cannot be invented by an agent.
- **Steps:** 1) One page: problem, target users, jobs-to-be-done. 2) Core
  flows (numbered), launch scope vs later. 3) Explicit non-goals. 4) Success
  metrics with numbers and measurement method (feeds A42 events). 5) Open
  questions section; date and owner. 6) Link from AGENTS.md read-first list.
- **Example headings:** Problem · Users · Core flows · Non-goals · Metrics ·
  Launch scope · Open questions.
- **Pitfalls:** writing a feature wishlist with no user/metric; copying S16's
  example metrics; letting it grow past ~2 pages without splitting.
- **Acceptance/test:** Amol reviews; every current feature maps to a stated
  need or is listed out of scope.
- **Rollback:** doc-only; revert freely. Keep dated versions in git history.
- **Risk/deps:** product decisions are Amol's; stale PRD misleads agents —
  review when scope changes.
- **Owner:** needs Amol decisions; Agent drafts and asks questions.

### A03 — Write ARCHITECTURE.md (stack, data flow, services)
- **Timing:** Now · **Effort:** M (~2–4h) · **Impact:** H · **Sources:** S16, S06, S09
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. The content exists inside `CLAUDE.md` (structure, schema, auth, crons). Move it to its own doc as part of A01; do not write it from scratch.
- **Context:** S16's example maps React/Next.js + Node/Express + PostgreSQL,
  REST, JWT/Clerk, Prisma, Stripe, Sentry, PostHog, structure, data flow,
  scalability notes. S06/S09 supply candidate stacks (13-service web stack;
  mobile stack) — menus, not architecture.
- **Verified facts:** the S06/S09 services are real but "free" is conditional
  and the full 13-service list is over-provisioned for most apps; realistic
  commercial floor ≈ $65/mo + fees (see A40/VERIFICATION.md). Supabase
  includes auth, so Supabase + Clerk duplicates identity unless Clerk is
  chosen *instead* for orgs/SSO/prebuilt UI. Figma MCP needs a paid seat for
  real use. Refs: https://supabase.com/pricing · https://clerk.com/pricing ·
  https://help.figma.com/hc/en-us/articles/39252411778583-Figma-MCP-server-FAQs
- **Prerequisites:** repo + list of actually-deployed services/accounts (A40).
- **Steps:** 1) Map frontend/backend/DB/auth/payments/hosting/email/analytics.
  2) Request/data flow for the top 3 flows. 3) Folder structure and where new
  code belongs. 4) External services table (purpose, plan, owner) — keep in
  sync with A40 inventory. 5) Known bottlenecks and scale triggers (link A31).
  6) Decisions log: date, decision, alternatives rejected, why.
- **Example:** table `Layer | Choice | Why | Plan/limit` + a text flow diagram.
- **Pitfalls:** documenting the reel stack instead of the real one; phantom
  components; no decision rationale, so agents re-litigate choices.
- **Acceptance/test:** doc matches repo and deployed services; a new
  contributor/agent can trace one request end to end from the doc.
- **Rollback:** doc-only.
- **Risk/deps:** needs hosting/service truth from Amol.
- **Owner:** Agent drafts from repo; Amol confirms hosting/services.

### A04 — Write DESIGN_SYSTEM.md (tokens and components)
- **Timing:** Next · **Effort:** M (~2–4h) · **Impact:** M · **Sources:** S16, S05, S12, S08
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Park**. Tokens live in `@jambahr/config/tokens` with a drift test against the web theme; mobile spec in `docs/design/mobile/`. Missing: web component usage rules.
- **Context:** S16 shows colours, Inter type scale (H1 32/H2 24/body 16), 4px
  spacing, components, radii, breakpoints 640/768/1024/1280. S05/S12/S08
  design skills (Taste, Impeccable, Hallmark, UI/UX Pro Max) promise to fix
  generic UI — they need a system to conform to, or they invent one per screen.
- **Verified facts:** design skills are real but overlapping; sensible
  division is UI/UX Pro Max for palette/font lookup, Impeccable for
  critique/polish, Hallmark or Taste for new-page direction — not all
  always-on (A10). Counts in reels are version snapshots (UI/UX Pro Max Dec
  2026: 194 palettes, 74 font pairings, 141 guidelines). DESIGN_SYSTEM.md does
  not auto-load; point to it from AGENTS.md. Refs:
  https://github.com/nextlevelbuilder/ui-ux-pro-max-skill ·
  https://github.com/pbakaus/impeccable · https://code.claude.com/docs/en/memory
- **Prerequisites:** an existing UI to extract from, or Amol-approved direction.
- **Steps:** 1) Extract colours/type/spacing/radius/breakpoints from real UI
  (CSS variables/Tailwind config as source of truth). 2) Core components with
  states (default/hover/focus/disabled/loading/error). 3) Usage rules, not
  just values (when to use primary vs ghost button, etc.). 4) Accessibility
  minima: contrast, focus visible, touch target size (link A37). 5) Reference
  from AGENTS.md; optionally encode tokens in code so docs and code can't drift.
- **Example:** token table `color.primary #…`, `space.4 16px`, component entry
  `Button: variants, states, do/don't`.
- **Pitfalls:** redesigning by accident; documenting aspirational tokens the
  code doesn't use; letting a design skill override the system silently.
- **Acceptance/test:** new screens use documented tokens; spot-check 3 screens.
- **Rollback:** doc-only; token code changes revert via PR.
- **Risk/deps:** only worth it with a real UI.
- **Owner:** Agent drafts from UI; Amol approves look.

### A05 — Vet, then adopt at most one Claude plugin/skill at a time
- **Timing:** Now · **Effort:** S (~1–2h per candidate) · **Impact:** H · **Sources:** S08, S17, S12, S05, S18
- **JambaHR reality (checked 2026-12-27):** **Applies** · priority **Park**. Process rule, applies whenever a tool is proposed. The Superpowers methodology is already in use (`docs/superpowers/`); do not add a second one.
- **Context:** Reels push dozens of installable skills (S17 lists 30; its best
  advice is pick one row, add one). Each is code/prompts running with repo
  access; star counts are popularity, not safety.
- **Verified facts:** Anthropic's official `claude-code-setup` plugin is a
  read-only recommender (Apache-2.0) — a safe first step; it does not install
  or remove anything. Several reel installs are dead/moved (GSD archived →
  `open-gsd/gsd-core`; Obsidian Skills → `obsidianmd/obsidian-skills`).
  Telemetry can be default-on (Modern Web Guidance, claude-mem reports).
  Licence traps exist (Onyx EE, Awesome Claude Code CC BY-NC-ND, OpenMontage
  AGPL-3.0, Karpathy Skills no licence file). Full registry: VERIFICATION.md.
  Refs: https://github.com/anthropics/claude-plugins-official ·
  https://code.claude.com/docs/en/features-overview
- **Prerequisites:** a named job the tool must do; throwaway branch/repo for trial.
- **Steps:** 1) Run official `claude-code-setup` recommender first; treat its
  third-party suggestions as candidates, not approvals. 2) For a candidate:
  confirm exact owner/repo (reel owners are often garbled — see S12
  corrections), licence, recent commits, install script/hooks, network calls,
  credential/cookie access, telemetry + opt-out, data storage/deletion,
  uninstall path. 3) Set telemetry opt-outs *before* first run. 4) Trial on
  one real task in a branch; measure benefit (time, tokens, quality) vs
  without. 5) Record vetting note + keep/drop decision in docs; adopt at most
  one methodology (Superpowers/ECC/GSD/BMAD/gstack) and one design authority
  at a time.
- **Example vetting note fields:** repo@version · licence · hooks/scripts ·
  network/telemetry · credentials touched · trial task + result · decision ·
  uninstall command.
- **Pitfalls:** installing from a comment-gated link or lookalike repo (REA
  fake-copy trojan reported); prompt-based installs that read remote
  instructions (Archify) without inspection; stacking proxies (OmniRoute +
  Headroom + Caveman).
- **Acceptance/test:** written vetting note per adopted tool; nothing installed
  solely because a reel/star count said so.
- **Rollback:** documented uninstall + remove hooks/settings entries; verify
  with `/context all` that nothing still loads.
- **Risk/deps:** supply-chain and prompt-injection risk; context/token cost.
- **Owner:** Agent researches; Amol approves any install.

### A06 — Set up a lightweight spec → build → review workflow
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** H · **Sources:** S14, S08, S01
- **JambaHR reality (checked 2026-12-27):** **In place** · priority **Park**. Spec → plan → build → review already runs through `docs/superpowers/specs` and `plans`. Optional gap: a PR template.
- **Context:** S14's sponsored "software factory" is a DIY pattern: `/factory`
  orchestrator skill, spec-writer → builder → four parallel reviewers
  (security/UX/UI/code) → human escalation, single-writer `board.json`. S08's
  Superpowers/GSD are packaged methodologies for similar loops. S01 stresses
  plan-first and validation loops.
- **Verified facts:** no factory product exists to buy; official primitives
  support the pattern (skills on-demand, subagents isolated context, hooks
  enforce). Subagents count toward the same usage limits; model tiering
  (strongest for spec/security, cheaper for UX/UI/code) controls cost; current
  defaults moved to Opus/Sonnet 5.6 (Dec 2026). Refs:
  https://code.claude.com/docs/en/features-overview ·
  https://code.claude.com/docs/en/sub-agents
- **Prerequisites:** A01 docs exist; test command known; per-run budget set.
- **Steps:** 1) Start manual: PR template requiring spec, acceptance criteria,
  test evidence, reviewer checklist (security/UX/code). 2) Add two reviewer
  subagents first (security + code), not four. 3) Orchestrator skill only if
  manual loop proves valuable; single-writer state file; human approver gate
  before merge — never auto-merge to main. 4) Cap turns/budget per run; check
  `/usage` after. 5) Ship one real feature through the loop and record cost.
- **Example:** `.claude/agents/reviewer-security.md` with name/description
  frontmatter, read-only tools, checklist output format PASS/FAIL + findings.
- **Pitfalls:** over-automation burning tokens and hiding errors; reviewers
  rubber-stamping; adopting Superpowers *and* GSD *and* a factory at once.
- **Acceptance/test:** one feature shipped with spec, review notes, human
  approval and cost recorded.
- **Rollback:** remove skill/agent files; PR template revert.
- **Risk/deps:** sponsored-demo results unproven for this project.
- **Owner:** Agent sets up; Amol is final approver.

### A07 — Evaluate persistent-memory / context-compression tools
- **Timing:** Explore-only · **Effort:** M (~2–4h) · **Impact:** M · **Sources:** S05, S08, S17, S18
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Do A01 first; built-in memory plus a smaller instruction file may remove the need.
- **Context:** claude-mem (S05/S08/S18) promises cross-session memory; Headroom
  (S18/S17) promises context compression; Task Observer (S18) promises
  self-improving skills.
- **Verified facts:** claude-mem real (Apache-2.0, ~124k★) but adds hooks,
  worker, stored session data, observer-model cost, telemetry to disable.
  Headroom vendor scenarios: 21–57% fewer input tokens, 90%+ on repetitive
  JSON/logs, little on prose; "same results" not guaranteed; proxy sees
  prompts/tool output and its wrap may install extra tooling unless disabled.
  Task Observer only *proposes* skill updates for approval. Claude Code also
  has built-in auto memory — try that first (A01). Refs:
  https://github.com/thedotmack/claude-mem ·
  https://github.com/headroomlabs-ai/headroom · https://code.claude.com/docs/en/memory
- **Prerequisites:** A05 vetting; non-sensitive trial repo; telemetry off.
- **Steps:** 1) Baseline: repeat a representative task, record tokens/time/
  quality with built-in memory only. 2) Trial ONE candidate; check where data
  is stored, retention, deletion, what leaves the machine. 3) Re-run task;
  compare. 4) Keep/drop decision with evidence; document data location.
- **Pitfalls:** stale/wrong memory poisoning future sessions; stacking
  Headroom with OmniRoute/Caveman proxies; sensitive code in stored logs.
- **Acceptance/test:** keep/drop note with measured delta and deletion path.
- **Rollback:** uninstall per A05 note; delete stored memory data.
- **Risk/deps:** privacy; unverified savings claims.
- **Owner:** needs Amol approval; may need paid/API access.

### A08 — Assess model-routing / "unlimited usage" plugins — do not adopt blindly
- **Timing:** Explore-only · **Effort:** S (~1–2h) · **Impact:** L · **Sources:** S18
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Recommend rejecting: it would send code for a payroll product to third-party model providers.
- **Context:** S18 claims OmniRoute gives almost unlimited usage via 200+
  providers and up to 1.6B free tokens/month by auto-switching models.
- **Verified facts:** claim is **Misleading or false**. Project retracted the
  1.62B figure (Nov 2026); real recurring ≈117–135M counting shared pools
  once. Providers need your own accounts/keys/quotas/terms; free tiers may
  train on data; the answering model usually is not Claude, so quality/context
  change silently; gateway stores provider keys and sees prompts/code.
  Ref: https://github.com/cheaper-inference/OmniRoute
- **Prerequisites:** explicit Amol interest in multi-provider routing.
- **Steps:** 1) Read router + provider terms; map what code/prompts leave the
  machine and logging/retention. 2) Compare against official plan/API limits
  and cost (A40). 3) If trialled: isolated keys, hardened dashboard, no
  sensitive repo, quality spot-checks per routed model. 4) Written risk note;
  default decision is no.
- **Pitfalls:** breaching provider terms; account bans; silent model downgrade
  on hard tasks; key leakage via gateway.
- **Acceptance/test:** risk note with compliant-or-reject decision.
- **Rollback:** remove gateway, rotate provider keys used.
- **Risk/deps:** high — credentials, data leakage, ToS.
- **Owner:** needs Amol decision; credentials/ToS involved.

## Tooling trials

### A09 — Trial Chrome Modern Web Guidance skill (web projects only)
- **Timing:** Now (upgraded from Next after verification; web only) · **Effort:** S (~1–3h) · **Impact:** M · **Sources:** S13
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Lowered from Now: UI is Radix-based, so native dialog/popover guidance has limited value here. Optional trial.
- **Context:** S13: agents default to legacy JS; Google's skill pack teaches
  modern platform features (dialog, popover, anchor positioning). Creator demo
  cut a menu from 195 lines/22 listeners to native popover; vendor eval
  52%→92% (self-reported).
- **Verified facts:** official, v1.0 stable 2026-11-10, code Apache-2.0 /
  content CC-BY 4.0, install `npx modern-web-guidance@latest install`, works
  with Claude Code/Codex/Copilot. **Telemetry default-on** (agent search
  queries, not prompts); opt out first via `DISABLE_TELEMETRY=1`,
  `--telemetry=false`, or `.mwgrc` `"telemetry": false` (commit `.mwgrc` so
  the team inherits it). Guided runs use more tokens/time. Feature count
  grows (250 at reel time, 284 current README). Refs:
  https://developer.chrome.com/blog/modern-web-guidance-v1 ·
  https://github.com/GoogleChrome/modern-web-guidance
- **Prerequisites:** web frontend exists; A05 vetting (light — official source);
  telemetry opt-out set before install.
- **Steps:** 1) Set opt-out. 2) Install. 3) Trial on one menu/dialog component
  in a branch. 4) Compare JS lines, accessibility checks, tokens/time
  before/after. 5) Keep only if it measurably helps; note in AGENTS.md.
- **Example:** `DISABLE_TELEMETRY=1 npx modern-web-guidance@latest install`
  (verify current installer flags in README first).
- **Pitfalls:** installing before opting out; treating vendor eval as your
  benchmark; native features without fallback where browser support matters.
- **Acceptance/test:** before/after note on one component with keep/drop call.
- **Rollback:** uninstall skill; remove `.mwgrc` if added solely for this.
- **Risk/deps:** extra token/time per task; telemetry if misconfigured.
- **Owner:** Agent trials after A05; Amol approves install.

### A10 — Trial one design skill against DESIGN_SYSTEM.md
- **Timing:** Next · **Effort:** M (~2–4h) · **Impact:** M · **Sources:** S05, S12, S08, S17
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Only alongside a real redesign.
- **Context:** Taste, Impeccable, Hallmark, UI/UX Pro Max all promise less
  generic UI (S05/S12/S08/S17). Installing several creates conflicting rules.
- **Verified facts:** all real; division of labour — UI/UX Pro Max for
  palette/font/system lookup (MIT, bundled Python search), Impeccable
  (Apache-2.0, 24 commands, may download engine binary via hooks) for
  critique/polish, Hallmark (MIT; study mode fetches URL/screenshot — IP risk)
  or Taste (MIT; Node 22+, Chrome, may fetch credited photos) for new-page
  direction. Reel counts are snapshots. Refs in VERIFICATION.md registry.
- **Prerequisites:** A04 design system; A05 vetting; one target screen.
- **Steps:** 1) Pick ONE candidate matched to the job. 2) Run on one existing
  screen in a branch. 3) Compare against A04 tokens with screenshots.
  4) Keep/drop with evidence; record precedence vs DESIGN_SYSTEM.md.
- **Pitfalls:** skill silently overriding brand tokens; generated-asset
  rights; strict gates blocking work (Hallmark).
- **Acceptance/test:** one-screen before/after + keep/drop decision.
- **Rollback:** uninstall skill; revert branch.
- **Risk/deps:** taste is subjective; licence/prompt content check.
- **Owner:** Agent trials after A05; Amol judges look.

### A11 — Evaluate agent-browser options (Obscura vs agent-browser vs Playwright)
- **Timing:** Explore-only · **Effort:** M (~3–5h) · **Impact:** M · **Sources:** S15, S05
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Playwright covers current needs.
- **Context:** S15 promotes Obscura (Rust headless browser, MCP, "~10× faster
  than Chrome"); S05 promotes Vercel's agent-browser over Playwright.
- **Verified facts:** Obscura real (Apache-2.0, ~45k★) but speed is a vendor
  benchmark; independent test had Chrome headless shell faster on wall-clock,
  Obscura lighter on memory; engine diverges from Chromium on long-tail
  CSS/APIs/media/WebGL; stealth build raises ToS risk. agent-browser real
  (Apache-2.0) with smaller agent snapshots; Playwright remains stronger for
  deterministic CI tests. Refs: https://github.com/h4ckf0r0day/obscura ·
  https://github.com/vercel-labs/agent-browser
- **Prerequisites:** a named browsing job; isolated profile; no logged-in
  accounts without explicit approval.
- **Steps:** 1) Benchmark on your own pages (load/click/form/screenshot) vs
  current tooling. 2) Check security model: cookies/credentials reachable,
  domain allowlist, action policy. 3) Decide exploratory vs CI roles;
  Chromium fallback for correctness-critical checks.
- **Pitfalls:** credential/session exposure; scraping ToS; flaky non-Chromium
  rendering passing/failing differently from real users.
- **Acceptance/test:** benchmark note with real timings + security decision.
- **Rollback:** remove tool/MCP config; revoke sessions used.
- **Risk/deps:** browser agents are a credential risk.
- **Owner:** Agent evaluates; Amol approves credentialled browsing.

### A12 — Pilot multi-device mobile agent testing (mobile projects only)
- **Timing:** Later (Next only if a mobile app exists) · **Effort:** M (~4–8h) · **Impact:** M · **Sources:** S19
- **JambaHR reality (checked 2026-12-27):** **Prerequisite met** · priority **Park**. A mobile app exists (`apps/mobile`, Expo) with one Maestro smoke flow. Deterministic flows come first.
- **Context:** S19: `pierridotite/mobile-agent-testers` runs 20 Claude Code
  agents on simulators/emulators via GitHub Actions, persona bug reports with
  screenshots; LocalSend run found 46 distinct bugs in 69 min.
- **Verified facts:** repo MIT, real; cost median $0.27/phone (p90 $0.48,
  ~$0.14 after Dec cuts), caps ≤$3/agent; findings non-deterministic, keep
  non-blocking, not a replacement for deterministic E2E. Free runners are
  **public-repo only**; private macOS $0.062/min after included compute; Free
  concurrency 20 jobs/5 macOS. Subscription windows exhaust fast — batch 6–10
  or API key with caps. Refs: https://github.com/pierridotite/mobile-agent-testers ·
  https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- **Prerequisites:** mobile app + staging build; public-vs-private repo
  decision (builds/reports public unless encrypted); model budget approval.
- **Steps:** 1) Start with the 4-tester demo (~$0.87). 2) Scale to 3–5
  device/persona combos in CI, screenshot reports required. 3) Triage false
  positives; measure cost/run. 4) Only then consider 20-phone sweeps.
- **Pitfalls:** plan-window exhaustion mid-run; simulator artefacts reported
  as bugs (3/20 in LocalSend run); leaking a private app via public repo.
- **Acceptance/test:** pilot report — real bugs, false-positive rate, cost/run.
- **Rollback:** disable workflow; rotate keys used.
- **Risk/deps:** runner minutes, model cost, flaky reports.
- **Owner:** needs repo/CI + model budget approval.

### A13 — Evaluate automation/knowledge utilities only against a named use case
- **Timing:** Explore-only · **Effort:** M (~2–6h each) · **Impact:** L · **Sources:** S08, S12
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. No named use case yet.
- **Context:** S08/S12 candidates: Obsidian Skills, n8n-MCP, Onyx company
  knowledge, Last 30 Days research, Scrapling, Diagram Design, Humanizer,
  REA reverse engineering, plus S17's Graphify/Agent Reach/Understand
  Anything/Career Ops.
- **Verified facts:** all exist; risks differ sharply. Obsidian Skills now
  official-org (`obsidianmd/obsidian-skills`, MIT) — low risk if Amol uses
  Obsidian; agent edits vault files, so Git-track it. n8n-MCP (MIT) needs n8n
  API credentials — dev only, never direct prod edits. Onyx is a hosted app
  (MIT core + EE licence), not a skill. Last 30 Days (MIT) needs keys for some
  sources. Scrapling (BSD-3) stealth features = ToS/legal risk. REA (MIT)
  only on software you may inspect; verify exact owner `morluto/rea`.
  Agent Reach copies browser logins/cookies — secondary account only.
  Diagram Design/Humanizer are low-risk aids with accuracy/voice caveats.
  Registry: VERIFICATION.md.
- **Prerequisites:** written use case first ("answer from our docs", "weekly
  competitor scan"); A05 vetting; data-boundary decision.
- **Steps:** 1) Name owner, use case, data allowed in. 2) Vet per A05.
  3) Trial on non-sensitive data. 4) Keep only with owner + use case +
  data-boundary note. Respect robots/terms for scraping; rights check for
  reverse engineering.
- **Pitfalls:** private/company docs into unvetted tools; credential sprawl;
  research briefs treated as facts without source checks.
- **Acceptance/test:** each kept tool has owner/use case/boundary documented.
- **Rollback:** uninstall; revoke API keys/connector access; delete indexes.
- **Risk/deps:** credential/data exposure; scraping legality.
- **Owner:** needs Amol use case + credentials for connected data.

### A14 — Curate a small reference shelf instead of collecting repos
- **Timing:** Later · **Effort:** S (~1–2h) · **Impact:** L · **Sources:** S02, S08, S11, S01
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Low value.
- **Context:** S02's eight learning repos, S08's Awesome Claude Code directory,
  S11's 700+ Opus video prompts, S01's four videos.
- **Verified facts:** all eight S02 repos exist; licences vary — developer-
  roadmap is link-only (no copying), TheAlgorithms mixes MIT/GPL-3.0,
  awesome is CC0, free-programming-books CC-BY-4.0, Awesome Claude Code list
  is CC BY-NC-ND 4.0. Front-End-Checklist (~385 rules + MCP server) is the
  most actionable for shipping. S11 prompts are creators' work — inspiration
  with attribution. S01 is opinion; only the John Kim video is identifiable.
  Refs: SOURCES.md S02/S08/S11.
- **Prerequisites:** current project topics to match references against.
- **Steps:** 1) Pick ≤10 references tied to current work. 2) Link from docs
  with "use when…" per link. 3) Note licence handling where restrictive.
  4) Prune quarterly; no giant unfiltered dump.
- **Pitfalls:** collecting as procrastination; copying roadmap/checklist
  content into docs against licence.
- **Acceptance/test:** reference list with purpose per link.
- **Rollback:** doc-only.
- **Risk/deps:** low direct value if untied to a task.
- **Owner:** Agent curates; Amol picks topics.

## Security & auth

### A15 — Audit secrets: keys server-only, nothing committed
- **Timing:** Now · **Effort:** S (~1–2h) · **Impact:** H · **Sources:** S20, S03, S16
- **JambaHR reality (checked 2026-12-27):** **Needs action** · priority **Critical**. Do first. Full git history must be scanned, not just the current tree. Handle findings privately with Amol: never record them in this repo, its issues or PRs. Rotation, not deletion, is the fix. Also review whether client records in `docs/clients/` belong here.
- **Context:** S20 secure set includes server-side keys; S03 adds secret
  scanning on PRs; S16 template says never expose API keys.
- **Verified facts:** TruffleHog OSS (AGPL-3.0) scans git/GitHub for 800+
  secret types and can verify live keys; GitHub secret scanning is free on
  public repos, paid add-on on private. Client-bundled keys
  (`NEXT_PUBLIC_*`-style, mobile apps) are public by definition. Rotation, not
  commit deletion, is the fix for exposure. Refs:
  https://github.com/trufflesecurity/trufflehog ·
  https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security
- **Prerequisites:** repo access incl. history; list of providers/accounts.
- **Steps:** 1) Scan repo + history with TruffleHog/Gitleaks (never print
  values in reports — file/line/type only). 2) Confirm `.env` gitignored,
  only placeholders in `.env.example`. 3) Grep client bundle/config for
  server keys. 4) Move secrets server-side, least-privilege scopes.
  5) Rotate/revoke anything exposed; log rotations. 6) Inventory every secret:
  name, provider, where stored, owner, rotation date. 7) Wire scanner into CI
  (A21) so it stays fixed.
- **Example:** `trufflehog git file://. --only-verified` (adapt flags per
  current README; run locally, redact output before sharing).
- **Pitfalls:** history rewrite without rotation (secret still compromised);
  breaking deploys by rotating before updating env; secrets in logs (A33).
- **Acceptance/test:** no real secrets in repo/client bundle; rotation log for
  anything found; CI secret scan green.
- **Rollback:** restore previous env values if rotation breaks a deploy —
  then re-rotate correctly; never roll back to a compromised key in prod.
- **Risk/deps:** coordination with deploy/hosting.
- **Owner:** Agent audits repo; Amol rotates/revokes keys.

### A16 — Test and fix core auth flows end to end
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** H · **Sources:** S04, S06, S09
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Auth is **Clerk** (email code, phone OTP via MSG91, optional password). This item means testing the Clerk flows, including phone-only staff and multi-org logins. It is **not** a move to Supabase Auth; see the note below.
- **Context:** S04 auth section: signup/login, email verification, password
  reset, OAuth, rate limiting. S06/S09 stacks imply Clerk and/or Supabase Auth.
- **Verified facts:** Supabase Auth is included (50k MAU free) with RLS
  integration; Clerk free (50k retained users) adds prebuilt UI/orgs but no
  MFA/passkeys/SSO and keeps branding. The reels' "Supabase Auth alone"
  default is advice for a **new** app and does not apply here. JambaHR runs on
  Clerk only, so identity is not split. A separate, unstarted plan to move to
  Supabase Auth exists
  (`docs/superpowers/plans/2026-08-14-clerk-to-supabase-auth-migration.md`);
  it is its own project and needs its own go-ahead. Refs: https://supabase.com/pricing ·
  https://clerk.com/pricing
- **Prerequisites:** staging environment; test accounts; email/OAuth provider
  credentials and redirect URLs.
- **Steps:** 1) Checklist on staging: signup, verification email, login,
  wrong-password, reset flow, OAuth, logout, session expiry, deleted/disabled
  user. 2) Fix failures. 3) Regression tests: happy path + one failure each
  (feeds A35). 4) Confirm production keys/redirects differ from staging.
- **Pitfalls:** reset tokens not expiring/single-use; enumeration via error
  messages; OAuth redirect allowlist too broad.
- **Acceptance/test:** checklist passes on staging with evidence; gaps as issues.
- **Rollback:** auth changes behind flag/branch; keep previous provider config
  until verified.
- **Risk/deps:** provider credentials; email deliverability (A46).
- **Owner:** Agent tests/fixes; Amol provides test accounts.

### A17 — Audit password hashing and session-cookie settings
- **Timing:** Next · **Effort:** S (~1–3h) · **Impact:** H · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Mostly in place** · priority **Park**. Clerk owns password hashing and sessions; there is no in-house hashing to audit. Remaining: review the separate superadmin cookie login.
- **Context:** S20 secure set: Argon2id hashing, secure cookies (HttpOnly
  called out).
- **Verified facts:** OWASP Password Storage: Argon2id first choice, minimum
  19 MiB memory, t=2, p=1 (or equivalents 46 MiB/t=1, 12 MiB/t=3, 9 MiB/t=4,
  7 MiB/t=5), unique salt, PHC format. Cookies: `Secure; HttpOnly;
  SameSite=Lax/Strict`, narrow Path/Domain, `__Host-` prefix where possible,
  regenerate session on login/privilege change, idle + absolute timeouts.
  With managed auth this item becomes verifying provider settings — do not
  roll your own. Refs:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html ·
  https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- **Prerequisites:** know whether passwords are stored directly or via provider.
- **Steps:** 1) Identify hashing algorithm/params or provider equivalent.
  2) Check no plaintext/reversible storage. 3) Inspect cookie flags/expiry in
  staging responses. 4) Fix + plan migration (rehash on next login; session
  rule changes may log users out — communicate).
- **Example:** `Set-Cookie: __Host-session=…; Secure; HttpOnly; SameSite=Lax; Path=/`
- **Pitfalls:** weakening params for speed; SameSite=None without need;
  long-lived sessions with no absolute timeout.
- **Acceptance/test:** audit note pass/fix per item; fixes verified in staging.
- **Rollback:** revert cookie config; hashing migration is forward-only —
  keep verifier support for old hashes until all users migrated.
- **Risk/deps:** logout/migration impact.
- **Owner:** Agent audits; Amol approves auth changes.

### A18 — Add RBAC and tenant-isolation (IDOR) tests
- **Timing:** Next · **Effort:** M (~4–8h) · **Impact:** H · **Sources:** S20, S03
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Critical**. All server code uses the Supabase service-role client, which bypasses RLS, so the `org_id` filter in application code is the **only** tenant barrier. Some cross-org tests exist (attendance, holidays, mobile, payroll, reports); coverage is not systematic across the 67 action files.
- **Context:** S20: implement RBAC. S03: tamper user ID, tenant ID and role
  claim in Burp; if it works, authorisation/RLS is not protecting data.
- **Verified facts:** scanners miss broken access control/IDOR — manual/
  automated authorisation tests are the highest-value security item here.
  RLS presence does not prove per-object checks on every API path, especially
  service-role/backend paths that bypass RLS. Burp Community proxy+Repeater
  suffices for manual checks; it cannot save projects, so keep evidence
  outside the tool. Ref: https://portswigger.net/burp/communitydownload
- **Prerequisites:** role model from Amol; two test users in different
  tenants/roles; staging.
- **Steps:** 1) Define roles/permissions matrix. 2) Enforce server-side on
  every endpoint/object (not UI hiding). 3) Automated tests: user A reads/
  modifies user B's resource by ID tampering; lower-privilege token replays
  admin call; tenant ID swap. 4) Manual Burp pass on staging for flows tests
  miss. 5) Gate CI on the test suite (A35).
- **Example test:** `GET /api/orders/{B_order_id}` as A → expect 403/404, and
  `PATCH` likewise; list endpoints never return B's rows.
- **Pitfalls:** trusting client-sent role/tenant claims; service-role key in
  user-facing paths; 403 vs 404 leaking existence where that matters.
- **Acceptance/test:** cross-user tests fail closed in CI.
- **Rollback:** revert permission changes via PR; keep tests (they document intent).
- **Risk/deps:** needs clear role model.
- **Owner:** Agent implements/tests; Amol defines roles.

### A19 — Harden input handling: validation, SQL injection, XSS
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** H · **Sources:** S20, S03, S16
- **JambaHR reality (checked 2026-12-27):** **Mostly in place** · priority **Park**. No raw SQL client; queries go through supabase-js. The one free-text `.or()` filter strips structural characters. `dangerouslySetInnerHTML` only renders content from the repo. Remaining: 39 of 67 action files import Zod; review the rest.
- **Context:** S20: prevent SQL injection, validate inputs. S03: ZAP probes
  injection/XSS class flaws. S16 template: validate inputs.
- **Verified facts:** OWASP SQLi prevention: parameterised queries separate
  structure from data; allow-list structural parts that cannot be bound
  (table/column/sort direction); least-privilege DB account; escaping is a
  last resort. Parameter binding does not decide whether the caller may
  access the row — that's A18. Ref:
  https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
- **Prerequisites:** codebase access; list of raw-SQL/HTML/upload surfaces.
- **Steps:** 1) Grep for string-built queries, raw SQL, `dangerouslySetInnerHTML`-
  style sinks, unvalidated uploads. 2) Server-side validation/allow-lists
  (type, length, range, format) on every input. 3) Parameterise/ORM-bind all
  queries. 4) Contextual output encoding; sanitise rich text with a maintained
  library. 5) Upload rules: type/size, stored outside web root, randomised names.
  6) Injection test cases in CI.
- **Example:** `WHERE id = $1` with bound parameter, never `"WHERE id = " + id`;
  sort column chosen from `{created_at, name}` allow-list.
- **Pitfalls:** client-only validation; over-blocking legitimate data shapes;
  second-order injection via stored values.
- **Acceptance/test:** review shows no string-built queries; injection cases
  rejected safely; real user data shapes still pass.
- **Rollback:** revert per-endpoint; keep validation tests.
- **Risk/deps:** breaking legitimate input — test with realistic data.
- **Owner:** Agent implements.

### A20 — Add rate limiting and brute-force protection
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** M · **Sources:** S20, S04
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Limits exist for the assistant and feedback; Clerk covers its own sign-in. Review the other public endpoints.
- **Context:** S20 secure set and S04 auth section both call for rate limiting
  against brute force.
- **Verified facts:** OWASP API resource-consumption guidance: per-client/
  per-endpoint limits, stricter on auth/expensive endpoints, cap page/body
  size, return 429 with `Retry-After`. Ref:
  https://wstg.owasp.org/latest/16-API_Testing/06-Rate_Limiting_and_Resource_Consumption/
- **Prerequisites:** know auth + costly endpoints (AI calls, email, search);
  shared store if multi-instance (A31 statelessness).
- **Steps:** 1) Limits per IP + per account on login/signup/reset/OTP and
  expensive endpoints, sensible windows. 2) Progressive backoff/lockout;
  CAPTCHA only where abuse is plausible. 3) Log limit hits (A33) and alert on
  spikes (A34). 4) Test throttling in staging; check shared-IP/NAT impact.
- **Example:** login 5/min/IP + 10/hour/account → 429 `Retry-After: 60`
  (starting point — tune with logs, not a universal rule).
- **Pitfalls:** in-memory limiter per instance silently multiplying limits;
  locking out legitimate users behind NAT; no limit on password-reset email
  (spam/cost vector, see Resend daily cap in A40).
- **Acceptance/test:** repeated attempts throttled in staging; normal users
  unaffected.
- **Rollback:** raise/disable limits via config; keep logging.
- **Risk/deps:** false positives; tune with logs.
- **Owner:** Agent implements; Amol sets limits.

### A21 — Add CI security scanning (deps, code, secrets)
- **Timing:** Now · **Effort:** S (~1–2h) · **Impact:** H · **Sources:** S03, S20
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Critical**. Dependabot alerts are off and CI has no security scan. `npm audit --omit=dev` on 2026-12-27: 81 findings (4 critical, 45 high), not yet triaged for exposure. Several have non-major fixes; the Next.js ones need a major upgrade, which conflicts with the 14.2.x pin and needs its own decision. The repo is currently **public**, so GitHub scanning is free today; if it goes private use the free private path below.
- **Context:** S03: Snyk/GitHub code scanning on pushes + TruffleHog on PRs,
  continuous not one-off.
- **Verified facts:** GitHub code scanning + secret scanning are free on
  **public** repos; private/internal need paid Code Security / Secret
  Protection on Team/Enterprise. **Dependabot alerts + security updates are
  free on public and private, all plans.** Free private-repo path:
  Dependabot + TruffleHog/Gitleaks in Actions + optional Snyk free tier
  within caps. Refs:
  https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security ·
  https://github.com/trufflesecurity/trufflehog
- **Prerequisites:** GitHub repo connected with known visibility/plan (A40).
- **Steps:** 1) Enable Dependabot alerts + security updates. 2) Add secret
  scanner action on PRs (fail on verified secrets). 3) Add SAST/SCA:
  GitHub code scanning if public/paid, else Semgrep/Snyk-free equivalent.
  4) Triage rule: high/critical fixed before merge, rest ticketed with owner
  + date. 5) First run: triage all findings into issues, don't bulk-dismiss.
- **Example:** `.github/workflows/security.yml` running secret scan on
  `pull_request` and dependency review; pin action versions by SHA.
- **Pitfalls:** scanner noise causing blanket ignores; unpinned third-party
  actions (supply chain); assuming private-repo features are free.
- **Acceptance/test:** CI shows scans executing; first findings triaged.
- **Rollback:** disable workflow; keep Dependabot on.
- **Risk/deps:** false positives; plan/visibility gating.
- **Owner:** Agent adds once GitHub/CI connected.

### A22 — Run staging security tests (ZAP + manual API tampering)
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** H · **Sources:** S03
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Next**. First confirm there is a staging environment with its own database. Never run an active scan against the live project.
- **Context:** S03 trio: ZAP scan, Burp tampering, CI scanning (A21). This item
  is the first two, done safely and repeatably.
- **Verified facts:** ZAP (now by Checkmarx, Apache-2.0) baseline scan is
  passive; full scan actively attacks and can create/modify/delete data,
  trigger emails/payments — disposable staging, seeded data, explicit scope,
  destructive/logout endpoints excluded, never production/third parties
  without written permission. Scanners miss IDOR/logic flaws; manual tamper
  checklist (A18) is the core. Burp Community can't save projects. Refs:
  https://www.zaproxy.org/docs/docker/about/ ·
  https://www.zaproxy.org/faq/is-there-any-danger-when-scanning-with-zap-against-a-live-website-e-g-create-delete-update-corrupt-data/
- **Prerequisites:** staging that resembles prod; test accounts per role;
  written scope/permission (own systems only).
- **Steps:** 1) ZAP baseline in CI against staging. 2) Scheduled full scan on
  disposable staging with context/scope defined. 3) Manual tamper pass:
  swap user/tenant/role, replay lower-privilege token, test service-role
  paths. 4) Fix highs, retest, record evidence outside Burp. 5) Convert
  repeatable checks into A18/A35 automated tests.
- **Example:** `docker run zaproxy/zap-stable zap-baseline.py -t https://staging.example.com`
  (verify current image/flags in ZAP docs first).
- **Pitfalls:** active scan against prod; scanning third-party sites; treating
  clean report as proof of security.
- **Acceptance/test:** report with findings/fixes/retest; no unresolved highs
  at launch.
- **Rollback:** n/a (testing); fix reverts via PR.
- **Risk/deps:** scan load/data creation on staging.
- **Owner:** Agent runs/guides; own staging with approval only.

## Performance & scale

### A23 — Measure performance baseline; fix indexes and N+1 queries
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** H · **Sources:** S20, S07
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Indexes exist throughout the migrations; no measured baseline. Known defect: `getDailyAttendance` truncates at 1,000 rows, which is a correctness bug, not just speed.
- **Context:** S20 fast set: fix N+1. S07: indexed targeted queries instead of
  selecting everything; illustrative 50 ms→30 s query blow-up.
- **Verified facts:** numbers are illustrative; practice is standard. Measure
  before adding infrastructure (Redis/LB). Unbounded results are also an
  OWASP resource-consumption risk (A24 caps). Ref:
  https://wstg.owasp.org/latest/16-API_Testing/06-Rate_Limiting_and_Resource_Consumption/
- **Prerequisites:** realistic data volume (seeded staging); query logging/APM
  or DB `EXPLAIN` access.
- **Steps:** 1) Record p50/p95 for top endpoints/pages. 2) Inspect slow-query
  logs; `EXPLAIN ANALYZE` top offenders. 3) Add indexes for filter/sort/join
  columns; select only needed columns; batch N+1 (eager load / `IN` query /
  dataloader). 4) Re-measure same endpoints, same data. 5) Record before/after.
- **Example:** index on `(tenant_id, created_at DESC)` for tenant-scoped lists;
  verify with `EXPLAIN` that seq scan becomes index scan.
- **Pitfalls:** indexing everything (write/storage cost); optimising on empty
  dev data; caching (A26) before fixing queries.
- **Acceptance/test:** before/after timings; top slow queries addressed.
- **Rollback:** drop added indexes; revert query changes via PR.
- **Risk/deps:** migration time on large tables — use concurrent index builds
  where supported.
- **Owner:** Agent profiles/fixes with DB access.

### A24 — Paginate list APIs and debounce search
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** M · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Start with the 1,000-row truncation in A23. Report queries already paginate.
- **Context:** S20 fast set: paginate API results (animation shows 5/page —
  illustrative), debounce search.
- **Verified facts:** unbounded list responses are a performance and
  resource-consumption risk; cap page/body sizes. Cursor pagination with
  stable ordering scales better than offset on large/changing sets. Ref:
  https://wstg.owasp.org/latest/16-API_Testing/06-Rate_Limiting_and_Resource_Consumption/
- **Prerequisites:** list endpoint inventory; client coordination for contract change.
- **Steps:** 1) Default + max page size on every list endpoint. 2) Cursor
  pagination for large sets, offset acceptable for small admin lists.
  3) UI paging/infinite scroll with loading state (A38). 4) Debounce search
  (~250–400 ms starting point), cancel stale requests, ignore out-of-order
  responses.
- **Example:** `GET /api/items?limit=25&cursor=…` → `{items, next_cursor}`;
  server clamps `limit` to ≤100.
- **Pitfalls:** unstable ordering causing duplicates/gaps; breaking existing
  clients — version or add parameters compatibly.
- **Acceptance/test:** large lists load in pages; typing fires one settled
  request.
- **Rollback:** revert endpoint/UI; keep server max cap.
- **Risk/deps:** API contract change.
- **Owner:** Agent implements.

### A25 — Optimise images and compression (WebP, lazy-load, Brotli)
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** M · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Park**. Quick win: `apps/web/public/Jamba.png` is 1.5 MB and is used as favicon/logo. Vercel already handles compression.
- **Context:** S20 fast set: lazy-load images, WebP conversion, Brotli
  (animation: 900 KB→120 KB, 300 KB JPEG — illustrative).
- **Verified facts:** Brotli is for text assets (HTML/CSS/JS/JSON/SVG),
  negotiated via `Accept-Encoding: br`, effectively HTTPS-only in browsers,
  gzip fallback; never Brotli already-compressed images/video. WebP usually
  smaller than JPEG/PNG with fallback/quality checks; AVIF may beat it.
  Lazy-load below-fold only — lazy-loading the LCP hero hurts LCP. Good
  thresholds p75: LCP ≤2.5 s, CLS ≤0.1. Ref:
  https://web.dev/articles/defining-core-web-vitals-thresholds
- **Prerequisites:** measured page (Lighthouse/WebPageTest-style) before changes.
- **Steps:** 1) Responsive image sizes + WebP/AVIF with fallback. 2) Width/
  height attributes to reserve space (A37 CLS). 3) `loading="lazy"` below
  fold; eager + priority for hero. 4) Enable Brotli/gzip + cache headers at
  CDN/host. 5) Re-measure page weight/LCP; visual quality check.
- **Example:** `<img srcset="…480w, …960w" sizes="…" width="960" height="540" loading="lazy" alt="…">`
- **Pitfalls:** over-compression artefacts; missing alt text; compressing at
  origin per-request instead of CDN/build time.
- **Acceptance/test:** page weight and LCP improve; no broken images.
- **Rollback:** revert asset pipeline/config; originals retained.
- **Risk/deps:** quality loss if aggressive.
- **Owner:** Agent implements.

### A26 — Add a caching strategy with invalidation rules
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** M · **Sources:** S20, S10, S07
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. No measured need. Any cache key must include the org id.
- **Context:** S20/S10/S07 all push Redis caching; S10 claims 800→50 ms and
  −80% DB load (illustrative, unverified).
- **Verified facts:** cache-aside pattern — check cache, miss → DB → populate
  with TTL, write → invalidate. Gains depend on hit rate and cacheability;
  personalised/tenant data needs scoped keys, never shared. In-memory cache
  is per-instance and conflicts with horizontal scaling. Cache only after
  A23 query/index fixes. Ref: https://redis.io/docs/latest/develop/use-cases/cache-aside/
- **Prerequisites:** measured hot endpoint (A23); invalidation owner per data type.
- **Steps:** 1) HTTP/CDN caching first for public/static. 2) App cache
  (in-memory single-instance, Redis/Upstash when multi-instance) for proven
  hot, slow-changing reads. 3) TTL on every key; invalidate on write;
  stampede protection (lock/early refresh) for hot keys. 4) Hit-rate +
  latency metrics (A34). 5) Stale-data tests.
- **Example key:** `tenant:{id}:dashboard:v1` with 60 s TTL, invalidated on
  underlying write (starting point, tune by data freshness need).
- **Pitfalls:** caching private data under shared key (data leak); no TTL;
  cache stampede on expiry; adding Redis cost/ops before measuring.
- **Acceptance/test:** hot endpoint latency/DB load drops measurably;
  stale cases tested.
- **Rollback:** disable cache reads via flag; flush keys.
- **Risk/deps:** invalidation bugs; new infra cost needs approval.
- **Owner:** Agent implements; Amol approves infra/cost.

### A27 — Enable database connection pooling
- **Timing:** Next · **Effort:** S (~1–2h) · **Impact:** H · **Sources:** S10
- **JambaHR reality (checked 2026-12-27):** **Not applicable** · priority **Park**. The app reaches Postgres through supabase-js over HTTP, not direct connections, so there is no client pool to configure. Revisit only if a direct Postgres driver is added.
- **Context:** S10: pooling lets 50 requests share 10 connections; Supabase
  built in, PgBouncer self-hosted, "one config change".
- **Verified facts:** mode decision, not a toggle. Supabase shared pooler
  (Supavisor) on every project; dedicated PgBouncer pooler is paid-plan,
  transaction-only. **Transaction mode (6543)** suits serverless/short-lived
  clients but does not support prepared statements (disable in driver, e.g.
  `prepare: false`) or session state (`SET`, `LISTEN/NOTIFY`, session
  advisory locks, temp tables across transactions). **Session mode (5432)**
  suits persistent backends/migrations. Pooling fixes connection exhaustion
  only — not slow queries/N+1. Ref:
  https://supabase.com/docs/guides/database/connecting-to-postgres
- **Prerequisites:** know client type (serverless vs persistent), DB connection
  limits, driver settings.
- **Steps:** 1) Choose mode per client; app traffic and migrations may differ.
  2) Pool size matched to DB limits; tiny client pool per function instance.
  3) Disable prepared statements in transaction mode. 4) Load test (A28) for
  connection-exhaustion errors. 5) Document choice in ARCHITECTURE.md (A03).
- **Pitfalls:** migrations through transaction pooler; prepared-statement
  errors after switch; pool larger than DB allows.
- **Acceptance/test:** A28 load test shows no connection-exhaustion errors at
  target concurrency.
- **Rollback:** revert connection string/driver config.
- **Risk/deps:** transaction semantics; test carefully.
- **Owner:** Agent configures; Amol approves DB/hosting change.

### A28 — Load-test staging at a defined target (e.g. 100 concurrent users)
- **Timing:** Next · **Effort:** M (~3–5h) · **Impact:** H · **Sources:** S10, S07
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Needs separate staging first. Realistic target: the morning clock-in peak, not "100 users".
- **Context:** S10: simulate 100 users with k6/Artillery, 30-min setup. S07:
  find breaking points before real users do.
- **Verified facts:** k6 OSS free (AGPL-3.0), JS/TS scripts, local/CI;
  Grafana Cloud k6 paid. 100 virtual users is a starting smoke/load test, not
  production proof. Define concurrent users vs registered vs req/s, target
  p95/p99 + error rate, staging data parity, ramp/soak/spike profiles. Never
  load-test production/third-party APIs without permission and cost controls.
  Ref: https://github.com/grafana/k6
- **Prerequisites:** staging resembling prod (data volume, pooling A27);
  approved target; cost caps for any paid dependencies.
- **Steps:** 1) Scenarios for top flows incl. auth. 2) Ramp to target; record
  error rate, p95/p99, DB connections, bottleneck. 3) Fix top issue, rerun.
  4) Report pass/fail vs target + next bottleneck. 5) Keep script in repo;
  optional CI smoke profile.
- **Example:** k6 stages 0→50→100 VU over 5 min, thresholds
  `http_req_duration p(95)<500`, `http_req_failed rate<0.01` (starting points).
- **Pitfalls:** testing empty staging; hammering email/payment sandboxes;
  treating VU count as registered users.
- **Acceptance/test:** load-test report with pass/fail and next bottleneck.
- **Rollback:** n/a; stop test, clean seeded data.
- **Risk/deps:** staging cost/load; permission boundaries.
- **Owner:** Agent writes/runs; Amol approves target + staging use.

### A29 — Add idempotency, timeouts and safe retries for critical writes
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** M · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Mostly in place** · priority **Park**. Already there: `webhook_events` dedupe, `client_event_id` on mobile punches, disbursement idempotency keys, claim-before-send for reminders. Remaining: timeouts on external calls.
- **Context:** S20 scalable/reliable sets: idempotency keys, API timeouts.
- **Verified facts:** Stripe model — client-generated unique key (UUIDv4
  suggested, ≤255 chars), server saves first response and replays on retry,
  parameter mismatch errors, keys retained ≥24 h. Retry only idempotent
  operations, with backoff/jitter; webhooks duplicate by design. Ref:
  https://docs.stripe.com/error-low-level
- **Prerequisites:** identify critical POSTs (payments, orders, bookings) and
  webhook handlers.
- **Steps:** 1) Require `Idempotency-Key` on critical POSTs; store key +
  request hash + response with expiry. 2) Client/server timeouts on all
  external calls. 3) Retries with exponential backoff + jitter, idempotent
  ops only. 4) Webhook dedupe by event ID. 5) Duplicate-submit/webhook tests.
- **Example:** same key + same body → same response, one charge; same key +
  different body → 422.
- **Pitfalls:** key generated per retry instead of per operation; retrying
  non-idempotent POSTs; no timeout → hanging workers/queue build-up.
- **Acceptance/test:** duplicate tests create exactly one record/charge.
- **Rollback:** feature-flag idempotency enforcement; keep dedupe table.
- **Risk/deps:** payments/webhook design care; sandbox testing (A41).
- **Owner:** Agent implements.

### A30 — Move heavy work to a background job queue
- **Timing:** Later · **Effort:** L (~6–12h) · **Impact:** M · **Sources:** S20, S07
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Park**. `waitUntil`, Vercel Cron and Supabase pg_cron cover current needs. No queue until something measurably fails.
- **Context:** S20 scalable set + S07 async processing: email, reports, AI
  calls should not block requests.
- **Verified facts:** standard pattern; queues need retries with backoff,
  dead-letter handling, idempotent workers (A29) and backlog alerting (A34).
  No external claim beyond practice. Only when measured pain exists.
- **Prerequisites:** measured slow synchronous work (A23/A34); queue infra
  choice approved (provider-native vs Redis-backed vs DB-backed).
- **Steps:** 1) Enqueue job with payload IDs, not blobs. 2) Worker with
  retries, DLQ, visibility/logging. 3) Request returns 202 + status endpoint
  or notification. 4) Alert on backlog age/failure rate. 5) Failure drill:
  kill worker mid-job, verify safe retry.
- **Pitfalls:** non-idempotent jobs duplicating emails/charges; invisible
  failures; queue as premature architecture.
- **Acceptance/test:** slow task completes async; failure/retry demonstrated.
- **Rollback:** feature-flag back to synchronous path for low volume.
- **Risk/deps:** operational complexity/cost.
- **Owner:** Agent implements; Amol approves infra/cost.

### A31 — Plan scale-out only when metrics demand it
- **Timing:** Later · **Effort:** L (~8–16h) · **Impact:** M · **Sources:** S20, S07
- **JambaHR reality (checked 2026-12-27):** **Not applicable** · priority **Park**. Hosting is serverless (Vercel); there are no servers or load balancers to manage.
- **Context:** S20 scalable set: horizontal scaling, stateless servers, load
  balancing, circuit breakers, "million users" (unverified).
- **Verified facts:** statelessness (sessions/files externalised) is the
  prerequisite; circuit breaker = closed/open/half-open with fallback design;
  load balancing/instances help at real traffic and waste money before it.
  Triggers should be metrics (CPU, p95, error rate, queue age), not reel
  user counts.
- **Prerequisites:** A23/A28 data; A26/A27 done; hosting decision + budget.
- **Steps:** 1) Externalise sessions/files/cache state. 2) Document scale
  triggers and runbook. 3) Add instances + load balancer when triggered.
  4) Circuit breakers + timeouts (A29) around flaky dependencies with
  fallbacks. 5) Re-run A28 at new target.
- **Pitfalls:** premature architecture; in-memory cache/sessions breaking
  multi-instance; breaker without fallback = faster failure only.
- **Acceptance/test:** scale-out runbook with metric triggers; no premature spend.
- **Rollback:** scale back to single instance; stateless changes are safe to keep.
- **Risk/deps:** hosting/budget decisions.
- **Owner:** needs Amol/hosting decisions and budget.

## Reliability & observability

### A32 — Verify automated backups and do a restore drill
- **Timing:** Now · **Effort:** S (~1–3h) · **Impact:** H · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Unproven** · priority **Critical**. Supabase is on **Pro**, so the "free tier has no backups" warning does not apply. But no restore drill is recorded, and this database holds payroll and attendance. Uploaded files (Storage) are not part of database backups and need their own check.
- **Context:** S20 reliable set + sequencing advice: backups first, with secure
  items, before speed/scale.
- **Verified facts:** backups are proven only by restore tests. Note provider
  reality: Supabase free tier has **no automatic backups** and pauses after a
  week inactive — production data needs a paid plan or own backup job (A40).
  Ref: https://supabase.com/pricing
- **Prerequisites:** provider account access; scratch environment for restore.
- **Steps:** 1) Confirm schedule/retention for DB + file storage. 2) Restore
  into scratch; time it; verify row counts/key records. 3) Document recovery
  steps, RPO/RTO actually achieved, who has access. 4) Calendar the next drill.
- **Pitfalls:** restoring over production (scratch only); backups including
  secrets with broad access; untested file-storage restore.
- **Acceptance/test:** successful drill with date, duration, gaps recorded.
- **Rollback:** n/a; delete scratch restore after verification.
- **Risk/deps:** provider account ownership.
- **Owner:** Agent verifies/guides; Amol owns provider account.

### A33 — Add structured logging and error tracking
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** H · **Sources:** S20, S06
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Critical**. Sentry runs on client, server and edge. The urgent part is privacy: session replay is configured with `maskAllText: false` and `blockAllMedia: false`, on an app showing salary, bank and ID data. Turn masking on, then review consent and what is already stored. Structured logs come later.
- **Context:** S20 reliable set: structured logging. S06 stack: Sentry for errors.
- **Verified facts:** Sentry free = 5,000 errors/mo, **1 user**; PostHog free
  includes 100k error exceptions — pick one error tool initially (A40/A42),
  add Sentry when stack-trace depth/team seats matter. Logs must exclude
  secrets/PII. Refs: https://sentry.io/pricing · https://posthog.com/pricing
- **Prerequisites:** chosen tracker account/DSN; log destination decision.
- **Steps:** 1) Structured JSON logs: timestamp, level, request ID, route,
  status, duration, user/tenant ID where appropriate — no secrets/PII.
  2) Error tracker frontend+backend with release tagging, source maps
  (private). 3) Alert on new/high-frequency errors (A34). 4) Force a staging
  error; verify context quality.
- **Example:** `{"level":"error","request_id":"…","route":"/api/orders","status":500,"duration_ms":123}`
- **Pitfalls:** PII/secrets in logs; alert noise; free-tier event exhaustion
  by a loop — add sampling/rate limits.
- **Acceptance/test:** forced staging error appears with usable context; logs
  searchable by request ID.
- **Rollback:** disable tracker SDK via flag; keep structured logs.
- **Risk/deps:** data leakage; event limits.
- **Owner:** Agent implements; Amol provides account.

### A34 — Add uptime/health checks, alerts and p95 monitoring
- **Timing:** Next · **Effort:** S (~2–3h) · **Impact:** M · **Sources:** S06, S20
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Sentry and the biometric device-health cron exist. Missing: a health endpoint, external uptime checks, and alerts for cron jobs that stop running.
- **Context:** S06 stack: UptimeRobot monitoring. S20 reliable set: monitor
  p95 API latency.
- **Verified facts:** UptimeRobot free = 50 monitors, 5-minute interval, 1
  status page, email/push alerts; no SSL/API/DNS monitors on free. p95 needs
  SLO/alert thresholds, not just a dashboard. Ref: https://uptimerobot.com/pricing
- **Prerequisites:** health endpoint; alert destination Amol actually reads.
- **Steps:** 1) `/health` endpoint (shallow) + deep check for DB/queue if
  appropriate. 2) External uptime checks on key pages. 3) Alerts: downtime,
  error-rate spike, p95 breach — few and actionable. 4) Test alert end to end.
- **Pitfalls:** health endpoint that always returns 200; alert fatigue;
  monitoring only homepage while API is down.
- **Acceptance/test:** test alert reaches Amol; dashboard shows uptime + p95.
- **Rollback:** disable monitors/alerts; keep health endpoint.
- **Risk/deps:** noisy thresholds.
- **Owner:** Agent sets up; Amol provides monitoring account.

### A35 — Add integration tests for critical flows and gate CI on them
- **Timing:** Next · **Effort:** M (~4–8h) · **Impact:** H · **Sources:** S20, S19
- **JambaHR reality (checked 2026-12-27):** **Mostly in place** · priority **Next**. 170 test files run in CI on every PR. Gaps: `main` has no branch protection, so a red run does not block a merge; no test covers the Razorpay billing webhook; web type errors do not fail CI.
- **Context:** S20 reliable set: integration tests. S19 agent testing is
  exploratory and non-deterministic — it complements, never replaces,
  deterministic tests for payments/login/data integrity.
- **Verified facts:** mobile-agent-testers repo itself warns findings can be
  wrong and to keep it non-blocking. Deterministic CI tests are the gate;
  agent sweeps (A12) are discovery. Ref:
  https://github.com/pierridotite/mobile-agent-testers
- **Prerequisites:** test framework + staging/sandbox data strategy; CI (A21).
- **Steps:** 1) Cover signup/login, core create/read/update, payment sandbox
  (A41), authorisation denials (A18), idempotency duplicates (A29).
  2) Run on every PR; keep suite minutes-fast, deterministic, seeded.
  3) Demonstrate CI failing on a deliberately broken flow. 4) Quarantine +
  fix flakes immediately, never silently retry-forever.
- **Pitfalls:** tests against production data; shared mutable fixtures;
  coverage theatre on trivial code while auth/payments untested.
- **Acceptance/test:** CI gate demonstrated; suite runs in minutes.
- **Rollback:** mark suite non-blocking temporarily with a dated issue to fix.
- **Risk/deps:** flakiness erodes trust.
- **Owner:** Agent writes tests.

### A36 — Add rollback plan and tracing when complexity warrants
- **Timing:** Later · **Effort:** M (~4–8h) · **Impact:** M · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Park**. Vercel keeps previous deployments for rollback. Write down the database side: migrations are applied by hand and have no down path.
- **Context:** S20 reliable set: automated rollbacks, OpenTelemetry tracing.
- **Verified facts:** OpenTelemetry generates/exports traces, metrics and logs
  but is **not a backend** — storage/visualisation/alerting must be chosen
  separately. Rollbacks need DB-migration compatibility (expand/contract).
  Ref: https://opentelemetry.io/docs/what-is-opentelemetry/
- **Prerequisites:** deployment pipeline with versioned releases; migration
  discipline.
- **Steps:** 1) Document/automate rollback to previous release; rehearse on
  staging. 2) Migration rules: backwards-compatible first, destructive later.
  3) If multi-service: OTel tracing on key requests, sampled, to chosen
  backend. 4) Slow-request trace walkthrough.
- **Pitfalls:** rollback that DB schema makes impossible; tracing everything
  (cost/noise, PII in span attributes).
- **Acceptance/test:** rollback rehearsed; slow request traceable end to end.
- **Rollback:** this item *is* rollback; tracing removable via config.
- **Risk/deps:** hosting-dependent.
- **Owner:** Agent implements; hosting-dependent.

## UX & frontend quality

### A37 — Fix responsive layout, layout shift and basic accessibility
- **Timing:** Next · **Effort:** M (~3–6h) · **Impact:** M · **Sources:** S20, S13
- **JambaHR reality (checked 2026-12-27):** **Unmeasured** · priority **Next**. No accessibility or Core Web Vitals baseline found for the dashboard.
- **Context:** S20 looks-good set: responsive layouts, prevent layout shifts.
  S13: native dialog/popover/anchor positioning instead of legacy JS hacks.
- **Verified facts:** CLS good ≤0.1, poor >0.25; LCP good ≤2.5 s (p75).
  Skeletons must match final layout or they cause CLS themselves. Modern Web
  Guidance (A09) is the verified route to native patterns. Ref:
  https://web.dev/articles/defining-core-web-vitals-thresholds
- **Prerequisites:** key screens list; real-device or emulator check.
- **Steps:** 1) Test key screens at 360px and desktop widths. 2) Reserve
  space for images/embeds/ads (dimensions/aspect-ratio). 3) Native
  button/dialog/popover semantics where apt. 4) Keyboard focus order/visible
  focus, labels, contrast, touch targets. 5) Measure CLS/LCP before/after.
- **Pitfalls:** hover-only interactions; focus trapped/lost in modals;
  fixing CLS by hiding content.
- **Acceptance/test:** key flows usable at 360px and by keyboard; CLS reduced.
- **Rollback:** revert UI changes per screen.
- **Risk/deps:** design judgement needs Amol's eye.
- **Owner:** Agent implements; Amol reviews on real devices.

### A38 — Add loading, empty and error states (optimistic UI where safe)
- **Timing:** Next · **Effort:** M (~3–5h) · **Impact:** M · **Sources:** S20
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Only 2 `loading.tsx` and no route-level `error.tsx`; failures fall through to `global-error.tsx`.
- **Context:** S20 looks-good set: skeleton loaders, optimistic UI, proper
  empty states.
- **Verified facts:** standard UX practice; optimistic UI requires rollback/
  error handling and must exclude payments/irreversible actions. Skeletons
  matching final layout avoid CLS (A37). No other external claim to verify.
- **Prerequisites:** main views inventory; A04 component states.
- **Steps:** 1) Skeleton/loading for async views. 2) Empty states with next
  action. 3) Inline error + retry, preserving user input. 4) Optimistic
  updates only for low-risk actions (like, toggle) with failure rollback and
  reconciliation. 5) Demonstrate each state (storybook/flag/slow network).
- **Pitfalls:** optimistic success on payment/booking; infinite skeleton with
  no timeout/error; empty state with no call to action.
- **Acceptance/test:** every main view has loading/empty/error demonstrated.
- **Rollback:** revert per view; disable optimistic flag.
- **Risk/deps:** false-success UX if misapplied.
- **Owner:** Agent implements.

### A39 — Add motion/page-transition polish
- **Timing:** Later · **Effort:** S (~2–4h) · **Impact:** L · **Sources:** S20, S05
- **JambaHR reality (checked 2026-12-27):** **Not started** · priority **Park**. Polish only.
- **Context:** S20 looks-good set: smooth page transitions. S05:
  design-motion-principles skill for interactive components/animation.
- **Verified facts:** `kylezantos/design-motion-principles` real, MIT, ~1k★,
  create/audit modes; niche add-on after core design choice (A10), not a
  foundation. Respect `prefers-reduced-motion`. Ref:
  https://github.com/kylezantos/design-motion-principles
- **Prerequisites:** A37/A38 done; animation actually in scope.
- **Steps:** 1) Subtle transitions for route/state changes, short durations.
  2) Reduced-motion variant. 3) Measure performance/CLS impact on mid-range
  phone. 4) Optional A05-vetted motion skill trial on one component.
- **Pitfalls:** motion delaying task completion; vestibular triggers;
  polish jumping ahead of security/reliability.
- **Acceptance/test:** smooth on mid-range phone; reduced-motion respected.
- **Rollback:** disable transitions via CSS/config.
- **Risk/deps:** pure polish.
- **Owner:** Agent implements; Amol approves feel.

## Launch readiness

### A40 — Inventory the stack, services and free-tier limits; remove duplicates
- **Timing:** Now · **Effort:** S (~1–2h) · **Impact:** M · **Sources:** S06, S09
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Known: Supabase Pro, Vercel Pro (checked 2026-12-27), Clerk, Razorpay, Resend, Sentry, PostHog, Mapbox, Voyage, Anthropic, MSG91. Plans for the rest are unconfirmed. Clerk and Supabase are not duplicates: Supabase Auth is not used.
- **Context:** S06 lists 13 services as "free"; S09 lists a leaner mobile
  stack. Each service is cost, credentials and failure modes.
- **Verified facts:** free tiers exist but bite at launch — Vercel Hobby
  non-commercial only; Supabase free pauses + no backups; Resend 100
  emails/day; Sentry 1 user; Pinecone us-east-1 only; Clerk free no
  MFA/passkeys; Figma MCP paid seat for real use; RevenueCat free to $2,500
  MTR then 1%. Commercial floor ≈ $65/mo + payment %. Full table:
  VERIFICATION.md. Minimum viable subset for most builds: Claude Code +
  GitHub + Supabase + one host + PostHog; add the rest on concrete need.
- **Prerequisites:** Amol's account list; expected usage estimate.
- **Steps:** 1) Table every service: purpose, owner, plan, key limits, cost
  now and at expected usage, credentials location (A15 inventory). 2) Flag
  duplicates (Supabase Auth vs Clerk; PostHog errors vs Sentry) and unused
  services. 3) Keep/remove/upgrade decisions with trigger points. 4) Set
  billing alerts/limits where supported (PostHog, cloud). 5) Sync into
  ARCHITECTURE.md (A03).
- **Example columns:** `Service | Purpose | Plan | Limit that bites first | Cost @launch | Decision`
- **Pitfalls:** budgeting on promo/first-year prices (domain renewal);
  free-tier pause during launch week; orphaned paid seats.
- **Acceptance/test:** one-page inventory with keep/remove decisions and
  launch cost.
- **Rollback:** n/a; decisions reversible until services cancelled — export
  data before cancelling anything.
- **Risk/deps:** pricing/limits change — re-check at decision time.
- **Owner:** Agent inventories; Amol owns accounts/billing.

### A41 — Test payments/subscription lifecycle in sandbox
- **Timing:** Next · **Effort:** M (~4–8h) · **Impact:** H · **Sources:** S04, S06, S09
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. Payments are **Razorpay** (INR), not Stripe; no RevenueCat or in-app purchases. The webhook is signature-checked and deduplicated. Missing: tests for activate, cancel, fail and grace-period downgrade.
- **Context:** S04 payments section; S06 Stripe; S09 RevenueCat paywall.
- **Verified facts:** the Stripe and RevenueCat details behind the reels do not
  apply; JambaHR bills through Razorpay subscriptions. Check Razorpay's current
  test-mode docs before starting; they were not part of this verification.
- **Prerequisites:** payment account(s); sandbox/test-store setup; A29
  idempotency design.
- **Steps:** 1) Sandbox lifecycle: success, failure, upgrade, downgrade,
  cancel, refund, trial end, webhook retries/duplicates. 2) Verify
  entitlements match payment state after each. 3) Dunning/failed-payment UX
  and emails (A46). 4) Reconcile Razorpay fees in unit economics.
  5) Edge cases become issues; add A35 tests.
- **Pitfalls:** live keys in staging; entitlement granted on client callback
  instead of verified webhook; ignoring store commission in pricing.
- **Acceptance/test:** lifecycle checklist passes in sandbox.
- **Rollback:** disable checkout/paywall flag; refunds via provider dashboard.
- **Risk/deps:** only if monetised; live-mode changes need explicit approval.
- **Owner:** needs Amol payment account; Agent tests/implements.

### A42 — Define analytics events and privacy-respecting tracking
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** M · **Sources:** S04, S06, S09
- **JambaHR reality (checked 2026-12-27):** **Partial** · priority **Next**. PostHog loads only after cookie consent, but only page views are sent explicitly; no product events are defined.
- **Context:** S04 analytics section (user + page tracking); S06/S09 PostHog.
- **Verified facts:** PostHog free is generous (1M events/mo, 5k replays,
  100k exceptions, unlimited members; 1 project, 1-yr retention) and can
  cover errors initially instead of Sentry. Consent/cookie obligations
  (A43) apply before enabling replay/autocapture. Set billing limits. Ref:
  https://posthog.com/pricing
- **Prerequisites:** PRD metrics (A02); consent decision (A43).
- **Steps:** 1) Small event taxonomy: signup, activation, core action,
  payment + page views; naming convention + properties allow-list (no
  sensitive payloads). 2) Implement; verify test journey end to end.
  3) Dashboards for launch metrics; retention/opt-out documented. 4) Decide
  replay on/off with consent + masking.
- **Example events:** `user_signed_up`, `core_action_completed`,
  `checkout_completed` with non-sensitive properties only.
- **Pitfalls:** tracking PII/free-text; autocapture collecting form data;
  events nobody will ever query.
- **Acceptance/test:** events visible for test journey; no sensitive payloads.
- **Rollback:** disable SDK/flag; delete collected data per provider tools.
- **Risk/deps:** privacy/consent legal risk.
- **Owner:** Agent implements; Amol approves what is tracked.

### A43 — Publish legal pages and cookie consent as required
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** M · **Sources:** S04
- **JambaHR reality (checked 2026-12-27):** **In place** · priority **Park**. Privacy, terms, account-deletion page and cookie banner are live. Re-check the text against Sentry replay (A33).
- **Context:** S04 legal section: privacy policy, terms, cookie consent
  especially for EU/GDPR.
- **Verified facts:** no tool claim to verify; obligations depend on target
  regions, data collected (A42), payments (A41) and app-store rules. Agent
  drafts are not legal advice; do not copy another company's policy.
- **Prerequisites:** target regions/users; actual data inventory (A40/A42);
  qualified review where risk warrants.
- **Steps:** 1) Draft privacy/terms/cookie consent matched to real data use
  and subprocessors (list from A40). 2) Account/data deletion + export path.
  3) Link from footer/signup/paywall; consent before non-essential tracking.
  4) Legal review proportionate to risk; date/version pages.
- **Pitfalls:** policy promising things the app doesn't do (or vice versa);
  consent banner that tracks before consent; missing deletion path.
- **Acceptance/test:** pages live, consistent with A42 tracking and actual
  data use.
- **Rollback:** revert page content; keep prior versions archived.
- **Risk/deps:** legal exposure if wrong.
- **Owner:** needs Amol/legal input; Agent drafts structure only.

### A44 — Set up SEO basics and Search Console (public web only)
- **Timing:** Next · **Effort:** S (~2–3h) · **Impact:** M · **Sources:** S04, S02
- **JambaHR reality (checked 2026-12-27):** **In place** · priority **Park**. Sitemap, robots, Open Graph and site verification are in the code. Indexing status in Search Console not checked.
- **Context:** S04 marketing basics; S02 Front-End-Checklist includes SEO/
  launch rules.
- **Verified facts:** Search Console flow is verify ownership → optionally
  submit sitemap (a hint, not an indexing guarantee) → monitor indexing.
  Front-End-Checklist (~385 rules, MCP server available) is a verified
  reference for the detailed pass. Refs:
  https://developers.google.com/search/docs/monitor-debug/search-console-start ·
  https://github.com/thedaviddias/Front-End-Checklist
- **Prerequisites:** public web product + domain ownership (A46).
- **Steps:** 1) Titles/meta descriptions, canonical URLs, sitemap, robots.
  2) Social preview (Open Graph) images/text. 3) Verify Search Console,
  submit sitemap, check key-page indexing. 4) Structured data only where it
  truthfully describes content.
- **Pitfalls:** blocking crawlers in robots by accident; duplicate content
  without canonicals; SEO work on a private/mobile-only product.
- **Acceptance/test:** Search Console verified; key pages indexable with
  correct previews.
- **Rollback:** revert meta/robots/sitemap changes.
- **Risk/deps:** results take time; irrelevant if not public web.
- **Owner:** Agent implements; Amol verifies domain ownership.

### A45 — Add support/feedback and bug-report channel
- **Timing:** Now · **Effort:** S (~0.5–1h) · **Impact:** M · **Sources:** S04
- **JambaHR reality (checked 2026-12-27):** **In place** · priority **Done**. Built: in-app feedback dialog with page and browser context, founder email, triage at `/superadmin/feedback`, and support@jambahr.com. Removed from the first batch.
- **Context:** S04 feedback loop: support email + bug-report option.
- **Verified facts:** no external claim to verify. Early users will find bugs;
  capture context (page/app version) or reports are unactionable.
- **Prerequisites:** inbox/form destination Amol owns; triage owner.
- **Steps:** 1) Support email or form + in-app bug-report link capturing page,
  app version, account ID (with consent). 2) Auto-acknowledgement with
  expected response time. 3) Triage into issues with severity labels.
  4) Test message end to end.
- **Pitfalls:** public email spam (use form/filter); reports with no context;
  no owner, so inbox rots.
- **Acceptance/test:** test message arrives and becomes a tracked issue.
- **Rollback:** remove link/form; keep inbox.
- **Risk/deps:** spam; response-time expectations.
- **Owner:** Agent adds; Amol owns inbox.

### A46 — Set up domain, DNS, HTTPS and transactional email properly
- **Timing:** Next · **Effort:** S (~2–4h) · **Impact:** M · **Sources:** S06, S09
- **JambaHR reality (checked 2026-12-27):** **Mostly in place** · priority **Park**. jambahr.com is live behind Cloudflare DNS and sends through Resend. Remaining: confirm SPF, DKIM and DMARC.
- **Context:** S06 stack: Namecheap domain, Cloudflare DNS, Resend email.
  S09 mobile stack omits email entirely — auth/payments still need it.
- **Verified facts:** domain $12 first year is a promo; renewal ~$19.98/yr +
  ICANN fee. Cloudflare free DNS/CDN/SSL is real. Resend free: 3,000
  emails/mo but **100/day cap** — launch-day signup spikes break it; Pro
  $20/mo removes daily cap. Email authentication (SPF/DKIM/DMARC) determines
  inbox placement for verification/reset mail. Refs:
  https://www.namecheap.com/domains/ · https://resend.com/pricing ·
  https://www.cloudflare.com/plans
- **Prerequisites:** registrar/DNS/email accounts; current DNS records export
  before changes.
- **Steps:** 1) Domain + DNS records documented; HTTPS everywhere + HSTS when
  stable. 2) Transactional email domain verified with SPF/DKIM/DMARC
  (start DMARC `p=none`, monitor, then enforce). 3) Test verification/reset
  emails to major providers; check spam placement. 4) Plan for daily-cap
  breach at launch (upgrade trigger). 5) Renewal dates + auto-renew in A40.
- **Example:** DMARC TXT `_dmarc` → `v=DMARC1; p=none; rua=mailto:…` initially.
- **Pitfalls:** DNS change taking site/email down (lower TTL first, keep
  rollback records); DMARC enforcement before alignment verified.
- **Acceptance/test:** site resolves over HTTPS; auth emails deliver and pass
  authentication checks.
- **Rollback:** restore exported DNS records.
- **Risk/deps:** registrar/DNS/email account ownership.
- **Owner:** needs Amol registrar/DNS/email accounts.
