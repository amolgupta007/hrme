# Status tracker — AI Coding & Claude Tools action plan

Proposal backlog for hrme / JambaHR. Items are **not approved work until Amol selects them**.
Agents: update Status / Owner / PR or issue as items move; do not delete rows.

Status values: `Not selected` · `Selected` · `In progress` · `Done` · `Parked` · `Rejected`

| ID | Item | Timing | Effort (h) | Impact | In JambaHR today | Priority | Status | Owner | PR / issue |
|----|------|--------|------------|--------|------------------|----------|--------|-------|------------|
| A01 | Create AGENTS.md as the agent onboarding doc | Now | 1–2 | H | Partial | Next | Done |  | #83 |
| A02 | Write PRD.md (what, who, success metrics) | Now | 2–3 | H | In place | Park | Not selected |  |  |
| A03 | Write ARCHITECTURE.md (stack, data flow, services) | Now | 2–4 | H | Partial | Next | Done |  | #83 |
| A04 | Write DESIGN_SYSTEM.md (tokens and components) | Next | 2–4 | M | Partial | Park | Not selected |  |  |
| A05 | Vet, then adopt at most one Claude plugin/skill at a time | Now | 1–2 | H | Applies | Park | Not selected |  |  |
| A06 | Set up a lightweight spec → build → review workflow | Next | 3–6 | H | In place | Park | Not selected |  |  |
| A07 | Evaluate persistent-memory / context-compression tools | Explore-only | 2–4 | M | Not started | Park | Not selected |  |  |
| A08 | Assess model-routing / “unlimited usage” plugins — do not adopt blindly | Explore-only | 1–2 | L | Not started | Park | Not selected |  |  |
| A09 | Trial Chrome Modern Web Guidance skill (web projects only) | Now | 1–3 | M | Not started | Park | Not selected |  |  |
| A10 | Trial one design skill against DESIGN_SYSTEM.md | Next | 2–4 | M | Not started | Park | Not selected |  |  |
| A11 | Evaluate agent-browser options (Obscura vs Playwright-style) | Explore-only | 3–5 | M | Not started | Park | Not selected |  |  |
| A12 | Pilot multi-device mobile agent testing (mobile projects only) | Later | 4–8 | M | Prerequisite met | Park | Not selected |  |  |
| A13 | Evaluate automation/knowledge utilities only against a named use case | Explore-only | 2–6 | L | Not started | Park | Not selected |  |  |
| A14 | Curate a small reference shelf instead of collecting repos | Later | 1–2 | L | Not started | Park | Not selected |  |  |
| A15 | Audit secrets: keys server-only, nothing committed | Now | 1–2 | H | Needs action | Critical | In progress |  | #83 |
| A16 | Test and fix core auth flows end to end | Next | 3–6 | H | Partial | Next | Not selected |  |  |
| A17 | Audit password hashing and session-cookie settings | Next | 1–3 | H | Mostly in place | Park | Not selected |  |  |
| A18 | Add RBAC and tenant-isolation (IDOR) tests | Next | 4–8 | H | Partial | Critical | Done |  | #83 |
| A19 | Harden input handling: validation, SQL injection, XSS | Next | 3–6 | H | Mostly in place | Park | Not selected |  |  |
| A20 | Add rate limiting and brute-force protection | Next | 2–4 | M | Partial | Next | Not selected |  |  |
| A21 | Add CI security scanning (deps, code, secrets) | Now | 1–2 | H | Not started | Critical | Done |  | #83 |
| A22 | Run staging security tests (OWASP ZAP + manual API tampering) | Next | 3–6 | H | Not started | Next | Not selected |  |  |
| A23 | Measure performance baseline; fix indexes and N+1 queries | Next | 3–6 | H | Partial | Next | Not selected |  |  |
| A24 | Paginate list APIs and debounce search | Next | 2–4 | M | Partial | Next | Not selected |  |  |
| A25 | Optimise images and compression (WebP, lazy-load, Brotli) | Next | 2–4 | M | Partial | Park | Not selected |  |  |
| A26 | Add a caching strategy with invalidation rules | Next | 3–6 | M | Not started | Park | Not selected |  |  |
| A27 | Enable database connection pooling | Next | 1–2 | H | Not applicable | Park | Not selected |  |  |
| A28 | Load-test staging at a defined target (e.g. 100 concurrent users) | Next | 3–5 | H | Not started | Park | Not selected |  |  |
| A29 | Add idempotency, timeouts and safe retries for critical writes | Next | 3–6 | M | Mostly in place | Park | Not selected |  |  |
| A30 | Move heavy work to a background job queue | Later | 6–12 | M | Partial | Park | Not selected |  |  |
| A31 | Plan scale-out only when metrics demand it | Later | 8–16 | M | Not applicable | Park | Not selected |  |  |
| A32 | Verify automated backups and do a restore drill | Now | 1–3 | H | Unproven | Critical | In progress |  | #83 |
| A33 | Add structured logging and error tracking | Next | 2–4 | H | Partial | Critical | Done |  | #83 |
| A34 | Add uptime/health checks, alerts and p95 monitoring | Next | 2–3 | M | Partial | Next | Not selected |  |  |
| A35 | Add integration tests for critical flows and gate CI on them | Next | 4–8 | H | Mostly in place | Next | Not selected |  |  |
| A36 | Add rollback plan and tracing when complexity warrants | Later | 4–8 | M | Partial | Park | Not selected |  |  |
| A37 | Fix responsive layout, layout shift and basic accessibility | Next | 3–6 | M | Unmeasured | Next | Not selected |  |  |
| A38 | Add loading, empty and error states (optimistic UI where safe) | Next | 3–5 | M | Partial | Next | Not selected |  |  |
| A39 | Add motion/page-transition polish | Later | 2–4 | L | Not started | Park | Not selected |  |  |
| A40 | Inventory the stack, services and free-tier limits; remove duplicates | Now | 1–2 | M | Partial | Next | Not selected |  |  |
| A41 | Test payments/subscription lifecycle in sandbox | Next | 4–8 | H | Partial | Next | Not selected |  |  |
| A42 | Define analytics events and privacy-respecting tracking | Next | 2–4 | M | Partial | Next | Not selected |  |  |
| A43 | Publish legal pages and cookie consent as required | Next | 2–4 | M | In place | Park | Not selected |  |  |
| A44 | Set up SEO basics and Search Console (public web only) | Next | 2–3 | M | In place | Park | Not selected |  |  |
| A45 | Add support/feedback and bug-report channel | Now | 0.5–1 | M | In place | Done | Done |  |  |
| A46 | Set up domain, DNS, HTTPS and transactional email properly | Next | 2–4 | M | Mostly in place | Park | Not selected |  |  |

Amol approved the priority items on 2026-12-27 (Clerk to Supabase Auth stays parked). Results:

- **A01** Done: Split into `AGENTS.md`, `docs/agents/`, `.claude/rules/`.
- **A03** Done: Covered by `docs/agents/overview.md`, `database.md` and `platform.md`.
- **A15** In progress: Code scan done. Remaining steps are the owner's, outside the repo.
- **A18** Done: Actions and API routes read, gaps fixed, guard and cross-company tests added.
- **A21** Done: `security.yml` and Dependabot added. Next.js major upgrade stays open.
- **A32** In progress: Runbook written. The drill itself needs the owner.
- **A33** Done: Sentry replay masked. Structured logging not started.

**Timing** is the generic label from the reels. **Priority** is JambaHR-specific and wins:
`Critical` · `Next` · `Park` · `Done`.
