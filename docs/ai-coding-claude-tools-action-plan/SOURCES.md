# Sources — AI Coding & Claude Tools (20)

Detailed, paraphrased digests of every save in the collection, expanded and
internet-verified on **2026-12-27** so that no agent needs to re-watch a reel.
Each entry: what the save actually says, the named tools/repos/claims, what
verification found (full claim table in [VERIFICATION.md](VERIFICATION.md)),
and which action items it feeds. Star counts and prices are volatile
snapshots labelled with the check date. Nothing here is copied from captions
or transcripts; substance is restated in our own words.

**How to read verdicts:** Verified = official/primary source confirms ·
Partly true = real but dated, conditional or overstated · Unverified = no
independent evidence found · Misleading or false = contradicted by evidence ·
Not found = could not locate.

---

## S01 — [@techwithprateek](https://www.instagram.com/p/DVDRkwiEpHb/) — four videos to watch (carousel, 2026-02-21)

**Substance.** Five slides: a cover plus four YouTube thumbnails, one takeaway
each in the caption; links are comment-gated, not in the post.
1. A video arguing coding is becoming less about writing syntax and more about
   problem-solving, system design and thinking like an engineer.
2. A Meta staff engineer's Claude Code workflow video — AI as a genuine coding
   partner for debugging, exploring ideas and accelerating work.
3. A video on learning hard subjects by breaking them into mental models and
   using active learning.
4. A career video arguing the tech industry is unfair and that asymmetric
   effort, consistency and positioning can beat raw talent.

**Verification.** Only item 2 is identifiable: John Kim's "How I use Claude
Code (Meta Staff Engineer Tips)", ~46 minutes, 50 tips from six months of
daily use; third-party summaries list concise CLAUDE.md, plan-first, fresh
focused context over bloated sessions, validation loops, targeted subagents,
parallel sessions/worktrees and limiting MCP servers
([summary](https://youtubecollector.com/v/how-i-use-claude-code-meta-staff-engineer-tips-mZzhfPle9QU)).
That is one practitioner's opinion, not Anthropic guidance — the official
equivalents are in A01/A06. Items 1, 3, 4: creators/URLs not identified in the
post; claims are opinion (**Unverified**). "Coding is largely solved" must
not be cited as a finding.

**Use:** mindset framing only. **Feeds:** A01, A06, A14.

## S02 — [@codingknowledge](https://www.instagram.com/p/C-2f9VnSx8N/) — eight GitHub learning resources (carousel, 2024-08-19)

**Substance.** Ten slides: title, eight repo slides with screenshots/URLs, and
a closing call to join the creator's Telegram/WhatsApp for a PDF of the list.
The eight, in order: The Algorithms (data structures/algorithms in many
languages); Tech Interview Handbook; Project Based Learning (curated
build-from-scratch tutorials); Front-End-Checklist (launch essentials);
sindresorhus/awesome (index of "awesome lists"); Developer Roadmaps;
Awesome Cheatsheets; Free Programming Books. No prices, stars or licence
claims are made; it is a discovery list, mostly README curation.

**Verification — all eight exist (checked 2026-12-27, stars volatile):**
- `TheAlgorithms` org, per-language repos (Python ~226,895★ MIT; Java ~67,622★
  MIT; C and JavaScript GPL-3.0, C++ MIT — licence varies, check per repo):
  https://github.com/TheAlgorithms
- `yangshun/tech-interview-handbook` ~144,106★, MIT:
  https://github.com/yangshun/tech-interview-handbook
- `practical-tutorials/project-based-learning` ~292k★, MIT, link curation,
  quality/link-rot varies: https://github.com/practical-tutorials/project-based-learning
- `thedaviddias/Front-End-Checklist` ~75k★, ~385 rules in 11 categories,
  website plus an MCP server, actively maintained — the most launch-relevant
  item here: https://github.com/thedaviddias/Front-End-Checklist
- `sindresorhus/awesome` ~544k★, CC0-1.0: https://github.com/sindresorhus/awesome
- `kamranahmedse/developer-roadmap` ~371.5k★, powers roadmap.sh, **custom
  restrictive licence**: personal use and link sharing only, no republishing
  content/images without consent — link, never copy into project docs:
  https://github.com/kamranahmedse/developer-roadmap
- `LeCoupa/awesome-cheatsheets` ~46,805★, MIT:
  https://github.com/LeCoupa/awesome-cheatsheets
- `EbookFoundation/free-programming-books` ~10,900 legally-free links,
  CC-BY-4.0: https://github.com/EbookFoundation/free-programming-books

**Use:** bookmark shelf (A14); Front-End-Checklist also feeds launch checks.
**Feeds:** A14, A44.

## S03 — [@mattmurphyai](https://www.instagram.com/reel/DZQU76-x-1G/) — security-testing trio

**Substance.** Premise: having row-level security, auth and HTTPS switched on
is not proof the controls hold. Three self-testing habits:
1. **Dynamic scan on staging** with ZAP (free/open-source, one Docker command)
   to crawl and probe for injection, XSS and broken-auth class flaws; fix in
   staging before production.
2. **Manual API authorisation tampering** in Burp Suite: intercept your own
   traffic and alter the user ID in a token, the organisation/tenant ID in a
   body, and the role claim; if another user's data, another tenant's records
   or admin endpoints become reachable, authorisation is not actually
   constraining access regardless of RLS.
3. **CI scanning:** a dependency/code scanner (Snyk or GitHub code scanning)
   on pushes, plus a secret scanner (TruffleHog) on pull requests.
Closing claim: continuous testing on every commit, same tool class as
professional testers; a $50,000 penetration-test figure is used rhetorically.

**Verification.**
- ZAP is real, free, Apache-2.0, Docker-packaged (baseline/full/API scans,
  GitHub Actions wrappers); note it left OWASP in 2023 and is now "ZAP by
  Checkmarx" — old `owasp/zap2docker-*` references are stale:
  https://www.zaproxy.org/getting-started/ ·
  https://www.zaproxy.org/docs/docker/about/
- Safety: passive/baseline scanning is safe; spidering is riskier; **active
  scanning can create/modify/delete data** and may be illegal without
  permission — staging with seeded data only:
  https://www.zaproxy.org/faq/is-there-any-danger-when-scanning-with-zap-against-a-live-website-e-g-create-delete-update-corrupt-data/
- "Tests for the Top 10" is **Partly true/misleading**: scanners do not
  reliably find broken access control/IDOR/business-logic flaws — exactly why
  step 2 matters. A clean scan is not proof of security.
- Burp Community (free) includes proxy/history, Repeater, Decoder, Sequencer,
  Comparer — enough for the tampering workflow; no scanner, no saved project
  files, Intruder throttled/demo. Professional adds those (paid):
  https://portswigger.net/burp/communitydownload
- GitHub code scanning and secret scanning are free on **public** repos;
  private/internal repos need paid Code Security / Secret Protection on
  Team/Enterprise. **Dependabot alerts are free on all plans/repos.** This
  changes A21 for a private personal repo (free path: Dependabot +
  TruffleHog/Gitleaks in Actions + optional Snyk free tier):
  https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security
- TruffleHog OSS scans git/GitHub for 800+ secret types and can verify live
  keys; AGPL-3.0. Rotate any verified secret — deleting the commit is not
  enough.
- $50,000 pen-test figure: **Unverified**, rhetorical.

**Feeds:** A15, A18, A19, A21, A22.

## S04 — [@saban.talks](https://www.instagram.com/reel/DWtiImTD6_C/) — launch checklist (2026-04-04)

**Substance.** Split-screen Hindi+English walkthrough of a "check before you
ship your vibe app" graphic; items ticked off as explained; list is
comment-gated. Despite a "7 things" title, six sections are shown:
1. **Legal & compliance:** privacy policy, terms, cookie consent (especially
   EU/GDPR).
2. **Auth & security:** signup/login tested, email verification, password
   reset, OAuth (e.g. Google) if included, rate limiting against brute force.
3. **Payments:** success *and* failure flows tested; subscription upgrade,
   downgrade, cancel.
4. **Analytics:** user-event tracking and page tracking.
5. **Marketing basics:** submit to Google Search Console and other search
   engines; SEO basics.
6. **Feedback loop:** support email and a bug-report option.
No tools, prices or legal specifics are named.

**Verification.** All six areas are sound standard practice (**Partly true**
as a complete list): it omits backups/restore, error/uptime monitoring,
transactional-email deliverability, account/data deletion, app-store review,
accessibility and staging-vs-production keys — A40–A46 add those rows.
Official anchors: Search Console verification/sitemap flow
(https://developers.google.com/search/docs/monitor-debug/search-console-start);
Stripe sandboxes + test clocks simulate renewals/trials/failures/portal
changes (https://docs.stripe.com/billing/testing); RevenueCat Test Store and
Apple/Google sandboxes do the same for in-app purchases
(https://www.revenuecat.com/docs/test-and-launch/sandbox).

**Feeds:** A16, A20, A41, A42, A43, A44, A45.

## S05 — [@zayluiss](https://www.instagram.com/reel/DYuyRJBJ4x8/) — five Claude Code add-ons (2026-05-24)

**Substance.** Talking-to-camera/screen demo installing five add-ons by
copying GitHub links into Claude Code, in order: (1) claude-mem for
persistent memory; (2) taste-skill to stop generic "AI slop" frontend;
(3) Impeccable for frontend-design improvement; (4) design-motion-principles
for interactive components/animation; (5) agent-browser, presented as
superior to Playwright for agent browser control. No quantitative claims,
owners, licences or caveats; ends as a build-in-public teaser. Commenters
asked for exact links and whether claude-mem/skills are worth their token
cost.

**Verification — identities and reality check:**
- `thedotmack/claude-mem` — real, Apache-2.0, ~124k★ late Dec 2026; hooks +
  local worker + stored session data + observer-model cost; anonymous
  telemetry reported on by default in one guide — disable it, use private
  tags: https://github.com/thedotmack/claude-mem
- `Leonxlnx/taste-skill` — real, MIT, ~124–134k★ Dec 2026; design skill with
  browser checker; outcome subjective/version-dependent:
  https://github.com/Leonxlnx/taste-skill
- `pbakaus/impeccable` — real, Apache-2.0, ~121–131k★; 24 design commands +
  detector rules; edit hooks may download a Rust engine binary:
  https://github.com/pbakaus/impeccable
- `kylezantos/design-motion-principles` — real, MIT, ~1k★, last commit
  reported 2026-05-30; create/audit modes, no bundled scripts reported:
  https://github.com/kylezantos/design-motion-principles
- `vercel-labs/agent-browser` — real, Apache-2.0, ~55–57k★; Rust
  browser-automation CLI/MCP. "Superior to Playwright" is **Partly
  true/misleading as a blanket claim**: smaller agent snapshots help
  exploratory browsing; Playwright is stronger for deterministic CI tests and
  WebKit: https://github.com/vercel-labs/agent-browser

**Substance for docs:** a discovery list, not evidence the five work together.
Taste + Impeccable + motion overlap in design authority; installing all three
without precedence rules risks conflicting instructions and extra context.

**Feeds:** A04, A05, A07, A10, A11, A39.

## S06 — [@brandontlew](https://www.instagram.com/reel/DVv4rJ-gAst/) — 13-service "free" app stack (2026-03-11)

**Substance.** Rapid-fire list, each service overlaid with role + price;
closing message is to stop overcomplicating and build. Exact list with
claimed prices: Claude (coding) **$20/mo**; Supabase (backend) FREE; Vercel
(deploy) FREE; GitHub FREE; Namecheap domain **$12/year**; Stripe **2.9% per
transaction**; **UptimeRobot** (monitoring) FREE; Clerk (auth) FREE;
Cloudflare (DNS) FREE; Sentry (errors) FREE; Resend (email) FREE; PostHog
(analytics) FREE; Pinecone (vector DB) FREE. Implied fixed cost ≈ $20/mo +
~$1/mo domain + payment fees. No limits or conditions are mentioned;
commenters pushed back on free-at-scale and Supabase+Clerk redundancy.

**Verification (checked 2026-12-27, volatile; full table in VERIFICATION.md):**
- Claude Pro $20/mo includes Claude Code — **Verified**; 5-hour + weekly
  limits shared across chat/Code:
  https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan
- Namecheap .com $12.08 first year on sale, **$19.98/yr renewal** + $0.20
  ICANN — $12 is a promo, not the run-rate (**Partly true/misleading**):
  https://www.namecheap.com/domains/
- Stripe 2.9% is US pricing **plus $0.30**; **India pricing is 2%**
  India-issued Visa/Mastercard, 3% foreign-issued, 4.3% international
  presentment + 2% conversion, Billing +0.7% of subscription volume
  (**Partly true; wrong for India**): https://stripe.com/in/pricing
- Every "FREE" service has a real free tier, but with launch-relevant caps:
  Vercel Hobby is **personal/non-commercial only**; Supabase free projects
  **pause after 1 week inactivity** with no automatic backups; Sentry free is
  **1 user**, 5,000 errors/mo; Resend free caps at **100 emails/day**;
  Pinecone Starter is AWS us-east-1 only; Clerk free has no MFA/passkeys and
  keeps Clerk branding; UptimeRobot free checks every 5 minutes.
- Overall "~$20/mo" is **Partly true**: true for a prototype inside all caps
  at once. A commercial launch breaks it first at Vercel (Pro $20/mo once you
  take payment/run ads) and Supabase (Pro from $25/mo). Realistic
  early-production floor ≈ $20 Claude + $20 Vercel + $25 Supabase + ~$20/yr
  domain renewal + payment percentages, before overages.

**Feeds:** A03, A16, A33, A34, A40, A41, A42, A46.

## S07 — [@mattmurphyai](https://www.instagram.com/reel/DXwtOTDA-gx/) — the scaling cliff

**Substance.** Premise: AI-generated apps are optimised for the demo, not for
load, so they degrade abruptly. Exact numbers claimed: 10 users fine, 100
slowing, 1,000 crashes; a query taking 50 ms at 100 rows takes 30 s at
100,000 rows; an API call on every page load is fine at 10 users and a "death
spiral" at 1,000. Countermeasures: properly indexed targeted queries instead
of selecting everything; deliberate caching (compute once, serve repeatedly);
async/background processing for email/reports; load testing with simulated
traffic before launch.

**Verification.** The four practices are **Verified** standard engineering.
Every number is **Unverified — illustrative**: no workload, concurrency
definition, infrastructure or benchmark is supplied. Directionally, unindexed
scans/sorts/N+1 do blow up with row count, but magnitude depends entirely on
query, indexes, row width, cache and hardware. Do not embed 10/100/1,000 as
thresholds; define concurrent users vs registered users vs requests/sec and
measure (A23/A28).

**Feeds:** A23, A26, A28, A30, A31.

## S08 — [@chase.h.ai](https://www.instagram.com/reel/DUzg0n1jRK-/) — seven Claude Code repos (2026-02-15)

**Substance.** Silent desk-setup video; substance is in the caption. Seven
repos as a productivity stack:
1. Obsidian Skills (`kepano/obsidian-skills`, claimed 7K+★, by Obsidian's
   CEO) — Claude Code creates/organises an Obsidian vault as a second brain.
2. n8n-MCP (`czlonkowski/n8n-mcp`) — claimed knowledge of all **1,084 n8n
   nodes** so Claude builds production-ready workflows instead of guessing.
3. UI/UX Pro Max (`nextlevelbuilder/ui-ux-pro-max-skill`, claimed 16K+★,
   50+ styles, 97 palettes, 57 font pairings, 9 stacks) — auto-generates a
   design system.
4. Claude Mem (`thedotmack/claude-mem`, claimed **20K+★ in 2 days**) —
   captures session activity, injects relevant context later.
5. GSD / Get Shit Done (then `glittercowboy/get-shit-done`) — spec-driven:
   interviews user, builds plan, executes phase by phase with verification;
   install then given as `npx get-shit-done-cc`.
6. Awesome Claude Code (`hesreallyhim/awesome-claude-code`, claimed 20K+★) —
   directory of skills/plugins/hooks/tools.
7. Superpowers (`obra/superpowers`, claimed 28K+★) — auto-enforces
   brainstorming, planning, TDD, code review, "no configuration".

**Verification.**
- Obsidian Skills moved to **`obsidianmd/obsidian-skills`** (old address
  redirects), MIT, ~58–60k★ Dec 2026; Steph Ango (kepano) is Obsidian's CEO —
  claim verified historically, address superseded:
  https://github.com/obsidianmd/obsidian-skills
- n8n-MCP real, MIT, ~18–23k★ in 2026 guides; 1,084 nodes was a period
  figure (later counts 1,396+, other definitions ~3,501). "Production-ready"
  is **Partly true** — generated workflows still need dev testing; never let
  an agent edit production workflows directly:
  https://github.com/czlonkowski/n8n-mcp
- UI/UX Pro Max Feb figures plausible for that version; by Dec 2026: 80
  searchable/51 active styles, 194 palettes, 74 font pairings, 141 UX
  guidelines, 23 stacks; MIT, ~166–172k★:
  https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- Claude-Mem repo/growth verified; "20K in 2 days" **Unverified**.
- **GSD original is archived** (June 2026): `glittercowboy/get-shit-done` →
  `gsd-build/get-shit-done` (archived); active continuation is
  **`open-gsd/gsd-core`**, install `npx @opengsd/gsd-core@latest`. Do not use
  the reel's install command: https://github.com/open-gsd/gsd-core
- Awesome Claude Code real directory, ~59k★ later 2026, list licence
  **CC BY-NC-ND 4.0**; inclusion is not a safety audit:
  https://github.com/hesreallyhim/awesome-claude-code
- Superpowers real, MIT, ~344k★ late Dec 2026, startup hook + methodology;
  "no configuration" is overstated — it is opinionated and adds process/token
  overhead: https://github.com/obra/superpowers

**Substance for docs:** mixes knowledge base, automation MCP, design skill,
memory, two competing methodologies (Superpowers vs GSD — a commenter already
asked if they conflict), and a directory. Do not run both methodologies
always-on without a division of labour.

**Feeds:** A04, A05, A06, A07, A10, A13, A14.

## S09 — [@sanjogsays](https://www.instagram.com/reel/DTPskCUDFKC/) — minimal mobile stack (2026-01-08)

**Substance.** Face-to-camera stack tied to his own calorie-tracking app built
in public. **No prices claimed** — the claim is completeness ("that's all you
need, just start"). Exact list: **Claude Code with Figma MCP**
(development/design-to-code); **Kiro, chosen for its free credits** (missed in
the first extraction); **Supabase** backend; **React Native** app; **PostHog**
analytics; **RevenueCat** paywall. Nothing on auth choice, error tracking,
CI/builds, app-store fees/accounts, push notifications or email.

**Verification.**
- Figma MCP is official (**Verified, with paywall nuance**): remote server on
  any seat/plan but View/Collab seats get ~20 tool calls/month; real use
  needs a paid-plan Dev seat (200 calls/day on Pro) or Full seat (5,000/day);
  desktop server is paid-seat only. "Free" only in a token sense:
  https://help.figma.com/hc/en-us/articles/39252411778583-Figma-MCP-server-FAQs
- Kiro free credits **Verified**: perpetual Free tier 50 credits/mo, limited
  models, no add-on credits; Pro $20/mo = 1,000 credits. Trial-grade, not a
  Claude Code replacement.
- Supabase/PostHog/RevenueCat/React Native each fit their slot; RevenueCat is
  free to **$2,500 monthly tracked revenue**, then 1% of *all* tracked
  revenue in months over threshold, on top of store commission; RevenueCat
  web Billing does not support India-based customers:
  https://www.revenuecat.com/pricing
- "All you need" is **Partly true**: omits auth decision, crash reporting,
  builds/CI, Apple/Google developer accounts and fees, push, email.

**Feeds:** A03, A16, A40, A41, A42, A46.

## S10 — [@mattmurphyai](https://www.instagram.com/reel/DYkAobpgwjI/) — surviving the first 100 users

**Substance.** Premise: an early signup surge locks the database, backs up API
queues and blanks the screen; three fixes, each claimed ~30 minutes. Exact
numbers: 50 people signing up breaks the app; without pooling 50 requests
open 50 DB connections and hit the limit, with pooling 50 requests share 10
connections; caching moves API response 800 ms → 50 ms and drops DB load
80%; load testing simulates 100 concurrent users, 30-minute setup. Steps:
(1) connection pooling — Supabase built in, PgBouncer for self-hosting, "one
configuration change"; (2) caching layer — Redis, Upstash or in-memory for
data not changing every second; (3) load test with k6 or Artillery, both
described as free.

**Verification.**
- Pooling principle **Verified**; the arithmetic is **Partly true** (assumes
  no app-side pool, long-held connections, low `max_connections`). Supabase
  shared pooler (Supavisor) is on every project; dedicated PgBouncer pooler
  is paid-plan: https://supabase.com/docs/guides/database/connecting-to-postgres
- "One config change" is a **misleading simplification**: transaction mode
  (port 6543, serverless/short-lived) vs session mode (5432, persistent).
  Transaction mode does **not** support prepared statements (driver must
  disable them) or session state (`SET`, `LISTEN/NOTIFY`, session advisory
  locks, temp tables across transactions). Migrations/long-lived backends
  need session/direct connections.
- 800→50 ms and −80% DB load: **Unverified — illustrative.** Cache-aside can
  give large wins on high-hit-rate, read-heavy, cacheable data; gains
  collapse with low hit rate, invalidation churn or personalised data. Needs
  TTL, invalidate-on-write, tenant-scoped keys, stampede protection.
  In-memory cache is per-instance and conflicts with horizontal scaling.
- k6 OSS is free, AGPL-3.0, JS/TS scripts, local/CI/Kubernetes; Grafana
  Cloud k6 is paid SaaS with a free tier. Artillery licensing was not
  verified in this pass — do not assert it. "30 minutes / 100 users" is a
  starting smoke test, not production proof:
  https://github.com/grafana/k6

**Feeds:** A26, A27, A28.

## S11 — [@brennanwells__](https://www.instagram.com/reel/DeQWqNXOa72/) — 500+ viral AI-video prompts (2026-10-08)

**Substance.** Repo shown on screen: `yihui-dev/awesome-opus5-5-videos`.
Claim: a giant collection of viral videos made with Claude Opus 5.5, **over
500 prompts**, so creators/marketers can scan reference videos, copy exact
prompts and recreate instead of starting from zero. Cutaway to a site called
"Skilly" showing grids of AI motion graphics/3D/games. CTA: comment for a
free Claude Code masterclass; caption is only that CTA.

**Verification.**
- Repo exists (**Verified**): viral Claude Opus 5.5 videos with
  creator-shared prompts, or the original post where none was published; MIT
  per downstream listing: https://github.com/yihui-dev/awesome-opus5-5-videos
- "Over 500 prompts" **Verified and grown**: README snapshot shows **703
  prompts**, 418 with live remakes, 100 highlighted; count volatile, cite as
  "700+ as of Oct 2026 README".
- "Future of AI video generation / steal exact prompts" is **Partly
  true/hype**: Opus 5.5 is a real Anthropic model, but the videos are
  animations **written as code** (HTML/Canvas/SVG/Three.js), not text-to-video
  output; some entries have no published prompt. Prompts are other creators'
  work — technique/inspiration with attribution, not verbatim reuse.
- Free masterclass via comment: **Unverified** (would need DM interaction).

**Use:** content-creation reference only, low priority unless video content is
a goal. **Feeds:** A14.

## S12 — [@sahni.ai](https://www.instagram.com/reel/Dfqsb-OB1DW/) — install these 10 GitHub repos (2026-11-12)

**Substance.** Ten full-screen cards (purpose, example prompt, GitHub URL)
plus comment-for-links CTA. Caption framing: all open source/free to clone,
most users run Claude at a fraction of capability without this layer.
1. **REA** — point an agent at an app to learn how it works, from visible
   behaviour to native binaries; card warns to only inspect software you have
   the right to inspect.
2. **Ponytail** — reuse existing code/stdlib first, write the minimum, keep
   security checks; review command flags over-engineering. Card claims author
   test "54k fewer lines, −20% cost, one model".
3. **Hallmark** — build hand-made-looking pages, audit against AI-slop
   patterns, study style from a URL/screenshot.
4. **Humanizer** — remove AI tells, based on Wikipedia's "Signs of AI
   writing"; rewrite hype words, em-dash overuse, lists of three; voice
   matching from a sample.
5. **Onyx** — self-hosted company-knowledge chat, formerly Danswer, claimed
   50+ connectors (Slack, Drive, Confluence, GitHub), answers with clickable
   sources; card correctly notes it is a hosted app, not a Claude skill, and
   you choose the model.
6. **Impeccable** — claimed 24 design commands (critique/audit, polish/
   bolder/quieter, harden for errors/edge cases/i18n).
7. **UI/UX Pro Max** — claimed 50+ styles, 161 palettes, 57 font pairings, 99
   UX guidelines; React/Next.js/Flutter/SwiftUI and more.
8. **Last 30 Days** — searches Reddit/X/YouTube/Hacker News/GitHub for this
   month's discussion; one dated, linked brief; some sources need API keys.
9. **Scrapling** — Python scraping library with MCP server; stealth mode for
   bot-blocking sites; adapts when layout changes; card warns to respect
   terms/robots.txt.
10. **Diagram Design** — plain English to polished diagram; claimed 39 types
    (flowchart, architecture, sequence, ER…); HTML/SVG/PNG export; re-renders
    drawio/Mermaid.

**Verification — several on-screen owners were garbled; correct repos:**
- `morluto/rea` (not mor/uts) — MIT, ~503–511k★ late Dec 2026; MCP/CLI
  driving external disassemblers (Ghidra/IDA/Hopper), does not decompile
  itself; rights/permission limits; a fake-copy trojan was reported in one
  analysis — verify owner exactly: https://github.com/morluto/rea
- `DietrichGebert/ponytail` — MIT, ~216–220k★. **"54k fewer lines" is
  Misleading or false as stated**: the author benchmark is **−54% lines**,
  −22% tokens, −20% cost, −27% time, 12 tasks, Haiku 4.5, n=4, author-run:
  https://github.com/DietrichGebert/ponytail
- `Nutlope/hallmark` (not huttop) — MIT, ~72–73k★; build/audit/redesign/study
  verbs; study mode raises IP/copying risk if used to clone:
  https://github.com/Nutlope/hallmark
- `blader/humanizer` — MIT, ~83k★; pattern catalogue grounded in the
  Wikipedia guide; not an AI-detector-bypass guarantee:
  https://github.com/blader/humanizer
- `onyx-dot-app/onyx` — MIT core + **enterprise `ee/` under separate
  licence**; 50+ connectors reported; multi-service hosting, connector
  credentials, indexed company data, model costs:
  https://github.com/onyx-dot-app/onyx
- `pbakaus/impeccable` (not phakus) — Apache-2.0; 24 commands verified
  version-dependent (earlier 23), 62 detector rules in current sources:
  https://github.com/pbakaus/impeccable
- `nextlevelbuilder/ui-ux-pro-max-skill` — Nov figures verified historically,
  superseded by Dec counts (see S08).
- `mvanhorn/last30days-skill` — MIT, ~87–88k★; later descriptions add TikTok,
  Polymarket, 15+ sources; some need keys/accounts; recency/source-quality
  bias: https://github.com/mvanhorn/last30days-skill
- `D4Vinci/Scrapling` — BSD-3-Clause, ~110–111k★; single-request to crawl,
  MCP/agent skill; stealth features create ToS/legal risk:
  https://github.com/D4Vinci/Scrapling
- `cathrynlavery/diagram-design` (no final "s") — MIT, ~83–84k★; 39 types was
  the period claim, later 45 then 54: https://github.com/cathrynlavery/diagram-design
- "All open source/free" is **Partly true/misleading**: Onyx EE, hosting,
  model/API costs and terms-bound scraping/research limit "free".

**Feeds:** A04, A05, A10, A13.

## S13 — [@bitbanter.ig](https://www.instagram.com/reel/Dfw_8SEsf7G/) — Chrome Modern Web Guidance (2026-11-15)

**Substance.** Hindi/Hinglish explainer of Google Chrome's Modern Web
Guidance v1.0 (launched 2026-11-10): agents default to legacy JS because
training data is full of it; a skill pack teaches modern platform features
(dialog, popover, anchor positioning…). Claims shown: a viral X post claiming
#1 on GitHub Trending in 48 hours, pass rate 56%→88%, "212 features", install
via `npx modern-web-guidance@latest install`; the reel's own graphics say
"#2 on GitHub Trending · 14 Nov", "+11,225 stars in 14 days", "16,920 stars
Nov 1→14", npm downloads 9.7K→37.2K/day; "250 modern web features" in caption
(HTML & DOM shown as 36). Creator's own coffee-menu task: without skill 22
`addEventListener`, 195 lines JS, 1/25 checks; with skill native popover +
anchor positioning, 25/25, overall 52%→92%. Telemetry warning: on by default,
sends agent search queries (not user prompts) to Google; opt out with
`export DISABLE_TELEMETRY=1` before installing. Caption cites
`github.com/GoogleChrome/modern-web-guidance` and the Chrome blog; works with
Claude Code, Codex, Copilot.

**Verification.**
- Official and real (**Verified**): Chrome for Developers blog, v1.0 stable
  2026-11-10, cross-browser stewardship (Firefox/Edge joining):
  https://developer.chrome.com/blog/modern-web-guidance-v1
- Repo `GoogleChrome/modern-web-guidance` (distribution; source/evals in
  `modern-web-guidance-src`); code Apache-2.0, guide content CC-BY 4.0;
  ~31,841★ in a crawl ~2026-12-26: https://github.com/GoogleChrome/modern-web-guidance
- Feature count **Partly true (dated)**: 250 at reel time, 212 in the viral
  post, current README 284; Chrome blog says "200+ use cases/guides".
- Eval 52%→92% is **vendor self-eval**: Google's tasks/graders; aggregate
  across three agents ~53→92, other runs differ; guided runs use more
  tokens/time; not a full accessibility audit.
- Menu task 1/25→25/25: **Unverified** creator paired run, n=1 demo.
- Trending #1 vs reel's own #2 graphic: **internally inconsistent**; exact
  November star/npm figures not independently verified.
- Telemetry **Verified**: collects installation counts, calling agent name,
  guide retrieval IDs, agent-generated CLI search queries; raw user prompts
  not collected. Opt-outs: `DISABLE_TELEMETRY=1`, `--telemetry=false`, or
  `"telemetry": false` in `.mwgrc` — set **before** first install.

**Feeds:** A09, A37. Verification upgrades A09 to Now (web projects only).

## S14 — [@zazencodes](https://www.instagram.com/reel/Dehe37HiSdQ/) — Claude Code "software factory" (2026-10-15, Anthropic-sponsored)

**Substance.** Disclosed sponsorship (#ad). **No product exists**: the creator
prompts Claude Code (shown v2.1.287, Opus 5.5, effort high) to build a
"visual software factory" inside his own website repo from skills, subagents
and markdown files, kept deliberately small. Architecture: one orchestrator
skill `/factory`; the session running it spawns every agent and is the **only
writer of `factory/board.json`**; loop is feature → spec-writer (Opus) →
builder (Opus) → four parallel reviewers (security Opus; UX, UI/design, code
quality Sonnet) → all PASS → approve/merge to main, or escalate "needs
human". Agent files: spec-writer, builder, reviewer-security, reviewer-ux,
reviewer-ui, reviewer-code, approver; the prompt first inspects the repo for
language, test command, conventions. Demo job name implies removing a course
paywall — do not present that use case as a template task. Longer version on
his YouTube.

**Verification.**
- "Software factory" as a named product: **Misleading if read that way** —
  DIY pattern in a sponsored demo; reliability beyond the demo unproven.
- Mechanism **Verified** against official docs: skills are on-demand
  workflows (`/name`), subagents have isolated context/own prompt/tools/model
  and return summaries, plugins bundle skills/hooks/subagents/MCP:
  https://code.claude.com/docs/en/features-overview
- Model tiering dated: Opus 5.5 real, but Opus/Sonnet 5.6 launched 2026-12-21
  at the same prices and became defaults on most plans (Enterprise stayed
  5.5). Use current defaults, strongest model for spec/security, cheaper for
  UX/UI/code review, with budget/turn caps. Subagent requests count toward
  the same usage limits as the main conversation:
  https://code.claude.com/docs/en/sub-agents

**Feeds:** A06 (reframe as DIY pattern; human approver gate before merge — do
not auto-merge to main as the loop diagram implies).

## S15 — [@techwithjulie](https://www.instagram.com/reel/DhVbL5gB7e1/) — Obscura agent browser (2026-12-24)

**Substance.** Promotional explainer. Claims: "GitHub just killed Google
Chrome"; a browser built specifically for AI agents (Chrome was built for
humans — tabs/extensions/windows agents don't need); free, $0, open source,
Rust, "around 43,000 GitHub stars"; "in its own tests" Chrome loads a simple
page in ~500 ms, Obscura in 51 ms, "almost 10× faster"; "it even inspired
Cloudflare's new AI browser"; connect to Claude Desktop via MCP to open
sites, read pages, click buttons, compare competitor pricing; comment
"Obscura" for the link. No repo URL in caption.

**Verification.**
- Exists (**Verified**): `h4ckf0r0day/obscura`, created 2026-04-13,
  Apache-2.0, very active (2,087 commits, 22 releases at check); V8 JS
  engine, CDP endpoint for Puppeteer/Playwright, native rendering without a
  Chromium process: https://github.com/h4ckf0r0day/obscura
- ~43k stars **Verified approx.** (45,123 checked 2026-12-27, volatile).
- 51 ms vs ~500 ms is the repo README's own benchmark table (static 51/~500;
  JS+XHR 84/~800; dynamic 78/~700) — **Partly true, vendor benchmark**. An
  independent 30-page test found Obscura render 90 s / no-render 52 s vs
  Chrome headless shell 41 s wall time, i.e. not universally faster; memory
  advantage was real (25 sessions: 802 MB no-render / 2,361 MB render vs
  4,255 MB Chrome shell).
- "Killed Chrome" **Misleading or false**: headless agent/scraping engine
  only, no GUI/tabs/address bar; README notes an evolving engine where
  long-tail CSS/Web APIs/media/WebGL may differ from Chromium.
- Cloudflare inspiration **Verified**: Cloudflare's Kitesurf (announced
  2026-08-06) cites Obscura as initial inspiration.
- MCP **Verified**: `obscura mcp` stdio/HTTP server, 14 tools (navigate,
  snapshot, screenshot, PDF, click, fill, type, press key, select, evaluate,
  wait, network, console, close), Claude Desktop config in README. "Compare
  competitor pricing" is a use case, not a feature. A stealth/
  anti-fingerprinting build exists — ToS/ethics flag for scraping use.

**Feeds:** A11 (stays Explore-only; trial only where Playwright/Chromium is
the bottleneck, with Chromium fallback).

## S16 — [@maxjohnscn](https://www.instagram.com/reel/DezSD_iNcG7/) — four docs before prompting (2026-10-22)

**Substance.** No narration; on-screen graphics + caption; templates gated
behind commenting "DOCS". Four markdown files to add "before writing a single
prompt", otherwise the agent guesses each session and pages drift/break:
1. **AGENTS.md** — onboarding/rules every session. Shown template: purpose
   (instructions for Claude Code/Cursor/Copilot), "before you start: read
   PRD.md, ARCHITECTURE.md, DESIGN_SYSTEM.md", general rules, useful commands
   (npm run dev/test/build), notes (ask before breaking changes, concise
   responses). ⚠️ Shown rules include "Use --yolo and read + fix + try again"
   — **do not copy this**; it contradicts safe-permission practice. Also
   "never expose API keys, validate inputs, follow SECURITY.md".
2. **PRD.md** — what you're building, who for, what it must do. Example:
   portfolio-site builder; overview, target users, core features, success
   metrics (1,000+ users/6 months, <15 min creation, >4.5/5 satisfaction).
3. **DESIGN_SYSTEM.md** (also rendered "DesignSystem.md" — naming
   inconsistent) — colours (example palette on dark background), typography
   (Inter, H1 32/H2 24/body 16), 4px spacing, components, radii, breakpoints
   (640/768/1024/1280).
4. **ARCHITECTURE.md** — frontend/backend/database/services. Example:
   React/Next.js + Node/Express + PostgreSQL, REST, JWT/Clerk, Prisma, Stripe,
   Sentry, PostHog; structure, data flow, scalability notes.
Comments ask where to upload the docs and suggest TESTING.md — the reel does
not explain loading mechanics. That gap is filled below.

**Verification (official Claude Code docs, checked 2026-12-27):**
- Practice is sound (**Partly true** as a guarantee): only AGENTS.md/CLAUDE.md
  auto-loads; PRD/DESIGN_SYSTEM/ARCHITECTURE load only if the instruction file
  points the agent at them or via `@` imports (which cost context every
  session). Docs are context, not enforced config.
- **Claude Code reads AGENTS.md natively since v2.1.277, with a catch:**
  default setting loads AGENTS.md **only if no `CLAUDE.md`, `.claude/CLAUDE.md`
  or `CLAUDE.local.md`** exists in the working directory or above; if both
  exist, only CLAUDE.md loads. Adding a personal `CLAUDE.local.md` silently
  stops AGENTS.md loading. Fixes: `@AGENTS.md` import at the top of CLAUDE.md
  (works on every version), or `/config` → Project instructions →
  `claude-md-and-agents-md`. Verify with `/context all` or `/memory`; check
  `claude --version` ≥ 2.1.277:
  https://code.claude.com/docs/en/memory
- Keep each instruction file **under ~200 lines** (official target); longer
  means more context and worse adherence. Imports (max 4 hops) organise but do
  not save context. To *block* an action regardless of model choice, use a
  PreToolUse hook or permissions in `.claude/settings.json`. `/init` generates
  a starter CLAUDE.md; auto memory is separate (Claude-written, per-repo).
- The `--yolo` template rule is **unsafe to copy** — excluded from A01.

**Feeds:** A01, A02, A03, A04, A15, A19. Highest-leverage low-risk idea in the
collection; A01 is rewritten around the verified loading mechanism.

## S17 — [@charliehills](https://www.instagram.com/reel/De9mZYXCGeB/) — 30 Claude plugins in five rows (2026-10-26)

**Substance.** Rapid slideshow of "30 best Claude plugins", five rows of six,
star counts and a running total. Advice: do not install all 30; pick the row
matching your week and add one. Correct row membership:
- **Row 1 — Code like a senior dev:** Superpowers, Matt Pocock Skills, ECC,
  Karpathy Skills, Ponytail, Agent Skills.
- **Row 2 — Research and understanding:** REA, Graphify, Agent Reach,
  Understand Anything, Career Ops, Last 30 Days.
- **Row 3 — Big projects, fewer tokens:** gstack, Caveman, Claude-Mem,
  Headroom, GSD, BMAD Method.
- **Row 4 — Design and visuals:** UI UX Pro Max, Taste, Archify, Impeccable,
  PPT Master, Diagram Design.
- **Row 5 — Writing and video:** Skills by Anthropic, OpenMontage,
  HyperFrames, Humanizer, I Have ADHD, Marketing Skills.
On-screen star figures totalled **3,578,884**.

**Verification.**
- The 30 names/rows are real (**Partly true** overall): "best" is star-ranked
  curation, not tested quality; exact total/snapshot **Unverified** — several
  counts conflict materially with a 2026-10-29 guide to the same 30 (e.g.
  REA, Taste, Impeccable, Anthropic Skills, ECC, Karpathy). Do not republish
  the reel's star table as current; stars are popularity signalling only.
- "Plugins" is loose terminology: the list mixes plugins, skills, CLIs, apps
  and workflows. Career Ops, PPT Master, OpenMontage, Agent Reach and REA are
  adjacent tools, not simple plugins.
- Repo identities/licences/risks for all 30 are in the registry in
  VERIFICATION.md. Notable: `mattpocock/skills` MIT; `affaan-m/ECC` MIT, very
  large hook/script surface; `multica-ai/andrej-karpathy-skills` has **no
  LICENSE file found** (README reportedly claims MIT) and is not by Karpathy;
  `addyosmani/agent-skills` MIT; `Graphify-Labs/graphify` Apache-2.0, install
  is `pip install graphifyy` (double-y — wrong-name risk);
  `Panniantong/Agent-Reach` MIT but copies browser logins/cookies for some
  sites — secondary account only; `garrytan/gstack` MIT with setup script;
  `JuliusBrussee/caveman` Apache-2.0 in Dec sources; `headroomlabs-ai/headroom`
  Apache-2.0 proxy; `bmad-code-org/BMAD-METHOD` licence field blank/
  NOASSERTION in some checks; `tt-a1i/archify` Apache-2.0, prompt-based
  install reading remote llms.txt is higher risk; `hugohe3/ppt-master` MIT;
  `anthropics/skills` official, per-skill licences; `OpenMontageInc/OpenMontage`
  **AGPL-3.0**; `heygen-com/hyperframes` Apache-2.0; `ayghri/i-have-adhd` MIT,
  own eval gate reportedly failed; `coreyhaines31/marketingskills` MIT,
  install subset only.
- "Don't install all 30; pick one row, add one" is **Verified as sound
  advice** — overlap, context cost, hooks/proxies and competing methodologies
  (Superpowers vs ECC vs GSD vs BMAD vs gstack) make simultaneous installation
  risky. This is the valuable part of the reel.

**Feeds:** A05, A07, A10.

## S18 — [@nick_saraev](https://www.instagram.com/reel/Dbn6ElTvw_W/) — five plugins (2026-08-04)

**Substance.** Talking-to-camera list of five plugins not to use Claude Code
without: (1) **OmniRoute** — almost unlimited usage via 200+ free providers in
speech / 251 providers, 90+ free on screen; auto-switches model when limits
run out; up to **1.6B free tokens/month**. (2) **Claude-Mem** — memory across
every session. (3) **Headroom** — sits between user and model, compresses/
removes unnecessary material for same results with fewer tokens. (4) **Claude
Code Setup** — claimed official Anthropic plugin; scans codebase, recommends
hooks/skills/subagents/MCP, removes useless fluff. (5) **Task Observer** —
meta-skill that watches work, learns style, constantly/automatically improves
other skills in background. Comment-for-links CTA; no owners, licences,
provider terms, privacy or cost caveats.

**Verification.**
- OmniRoute exists (`cheaper-inference/OmniRoute`, ex-`diegosouzapw/OmniRoute`,
  MIT, ~96k★ 24 Dec 2026) but the headline claims fail: provider counts are
  volatile (Dec README claimed 541 providers/140+ free offers); speech
  conflates total with free; providers need your own accounts/keys, quotas
  and terms; **the 1.6B figure was retracted by the project itself** in
  November 2026 — real recurring figure ≈117M, later guides ~135M, counting
  shared pools once. It is not "unlimited Claude": Claude Code becomes the
  harness while another provider's model usually answers. Verdict:
  **Misleading or false** for unlimited/1.6B:
  https://github.com/cheaper-inference/OmniRoute
- Claude-Mem **Verified** as in S05/S08, with hooks/worker/storage/cost/
  telemetry decisions.
- Headroom **Partly true**: vendor scenarios 21–57% fewer input tokens, 90%+
  on repetitive JSON/logs, little on prose; "same results" not guaranteed.
  Local proxy sees prompts/tool output; `headroom wrap claude` may install an
  extra code-memory tool unless disabled:
  https://github.com/headroomlabs-ai/headroom
- Claude Code Setup **Verified official**: in
  `anthropics/claude-plugins-official`, one read-only recommender skill,
  Apache-2.0, install `/plugin install claude-code-setup@claude-plugins-official`.
  Limitation: it **does not create/modify files** — "removes fluff" is
  **Misleading or false**; recommendations only, and any third-party installs
  it suggests still need A05 vetting:
  https://github.com/anthropics/claude-plugins-official
- Task Observer **Partly true/misleading**: `rebelytics/one-skill-to-rule-them-all`
  (CC BY 4.0, ~4.1k★) logs corrections/patterns and **proposes** skill updates
  for approval; it does not silently auto-improve skills, and needs a
  trigger/CLAUDE.md line or hook. Observation log may contain sensitive
  workflow detail.
- "Five plugins, free" **Partly true**: gateway + memory plugin + proxy +
  official plugin + meta-skill; model/provider/hosting costs and terms apply.
  OmniRoute and Headroom both insert a proxy/gateway layer — do not stack
  blindly.

**Feeds:** A05, A07, A08. A08 stays Explore-only with a default-no; Claude Code
Setup is promoted into A05 as an early low-risk step.

## S19 — [@aiwithbibek](https://www.instagram.com/reel/DgH_qkHBwh3/) — 20 mobile agent testers (2026-11-24)

**Substance.** Exact tool: **`pierridotite/mobile-agent-testers`** (note
spelling). Claims: open-source setup running **20 Claude Code agents**, each
on its own iPhone Simulator or Android emulator on GitHub's free runners, no
test scripts written by you; each agent plays a persona (iPhone SE in Swedish
at largest text, Pixel 7 at 200%, iPad in German), uses the app like a new
user, writes a bug report with numbered screenshots; also point all agents at
one feature, reproduce a bug on every phone, or compare two versions; built
for Flutter, React Native, Expo, native Kotlin/Swift "and more". Numbers: on
LocalSend (caption says 100k★) a 20-phone run found **46 distinct bugs in 69
minutes**; catch is model cost **~$0.15–$0.55 per phone** via subscription or
API key; caption states runners are only free on public repos (voiceover omits
the qualifier).

**Verification.**
- Repo **Verified**: created 2026-11-16, MIT, template-repo + plugin install;
  each tester is a Claude Code agent with its own emulator/simulator. Repo
  itself warns: non-deterministic, findings can be wrong, keep non-blocking,
  not a replacement for payment/login/data-integrity E2E:
  https://github.com/pierridotite/mobile-agent-testers
- LocalSend 46 bugs/69 min **Verified as repo self-report**: 20 phones (10
  Android/10 iOS), 14 languages, 103 reports grouped by hand into 46 distinct
  bugs (29 found by one agent only), 1 blocker, $4.62 model usage; 3/20 agents
  misread the simulator keyboard as app UI.
- Cost **Verified (repo-measured)**: median $0.27/phone, p90 $0.48, max $0.56
  across 30 Sonnet agents in the two largest runs; after December cache/tool
  cuts the same LocalSend agents cost ~$0.14 each. Stop rules ≤$3 and 400
  turns/agent, 120 min/job. Subscription use counts against plan limits
  instead of a bill — 20 agents can exhaust a 5-hour window in ~15 minutes;
  batch 6–10 or use an API key with caps.
- "Free runners" **Partly true**: standard GitHub-hosted runners are free and
  unlimited on **public** repos only (macOS included); larger runners never
  free. Private repos get included compute ($12/mo Free, $18 Pro/Team, $300
  Enterprise) then per-minute (Linux $0.006, Windows $0.010, macOS $0.062).
  Concurrency on Free: 20 jobs total, **5 macOS** — so 10 iOS testers queue,
  explaining the 69 minutes. A public testers repo also means builds/reports
  are public unless encrypted:
  https://docs.github.com/en/actions/reference/runners/github-hosted-runners

**Feeds:** A12, A35. A12 stays Later (Next only if a mobile app exists and the
public-repo/privacy decision is made); start with a 4-tester demo (~$0.87)
before any 20-phone run.

## S20 — [@samajhgaya.tech](https://www.instagram.com/reel/DhVvJr-RRra/) — 32 production prompts

**Substance.** Animated Hindi-narrated checklist of 32 prompts to give an AI
coding assistant, grouped 7/6/6/6/7. Caption sequencing: do not add everything
on day one — secure items and backups first, then speed, then scalability as
users grow. On-screen illustrative figures include a cached response ~0.02 s,
lazy-loading ~0.25 s, a 300 KB JPEG, Brotli shrinking 900 KB to 120 KB, N+1
collapsing 17 DB trips to 1, pagination at 5 items at a time, and "a million
users" in the scalability section. All are animation examples, not
measurements. The 32 tasks, restated:
- **Fast (7):** Redis cache for repeated reads; debounce search input;
  lazy-load images; convert photos to WebP; paginate API results; fix N+1
  queries; enable Brotli compression.
- **Looks good (6):** skeleton loaders; optimistic UI; prevent layout shifts;
  responsive layouts; proper empty states; smooth page transitions.
- **Secure (6):** Argon2id password hashing; API keys server-side only; RBAC;
  prevent SQL injection; rate limiting; secure cookies (HttpOnly called out).
- **Scalable (6):** horizontal scaling; background job queue; stateless
  servers; load balancing; circuit breakers; idempotency keys.
- **Reliable (7):** automated backups; structured logging; OpenTelemetry
  tracing; API timeouts; integration tests; automated rollbacks; monitor p95
  API latency.

**Verification.** Practices **Verified** as standard engineering, with
corrections that change how items must be implemented:
- Animation numbers **Unverified — illustrative** (Brotli 900→120 KB is an 87%
  reduction, possible only for highly compressible text). "Million users"
  unverified.
- Brotli is for text (HTML/CSS/JS/JSON/SVG), negotiated via
  `Accept-Encoding: br`, effectively HTTPS-only in browsers, gzip fallback;
  do not Brotli already-compressed images/video. WebP needs fallback/quality
  checks; AVIF may beat it. Lazy-load below-fold images only — lazy-loading
  the LCP hero hurts LCP. Pagination needs max page size + stable ordering/
  cursor. Core Web Vitals good thresholds at p75: LCP ≤2.5 s, CLS ≤0.1 (poor
  >4 s / >0.25): https://web.dev/articles/defining-core-web-vitals-thresholds
- Argon2id parameters matter: OWASP minimum 19 MiB memory, t=2, p=1 (or
  listed equivalents), unique salt, PHC format. With managed auth (e.g.
  Supabase Auth) this becomes "verify provider settings", not roll your own:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- SQLi: parameterised queries, allow-list structural parts (table/column/
  sort), least-privilege DB account, escaping last resort:
  https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
- Cookies: `Secure; HttpOnly; SameSite=Lax/Strict`, narrow Path/Domain,
  `__Host-` prefix where possible, regenerate session on login/privilege
  change, idle + absolute timeouts:
  https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- Rate limiting per client/endpoint, stricter on auth/expensive endpoints,
  cap page/body size, 429 + `Retry-After` (OWASP API resource consumption).
- Circuit breaker: closed/open/half-open, fail fast after threshold, trial
  calls after cooldown, fallback must be designed. Idempotency: Stripe model
  — client-generated unique key (UUIDv4 suggested, ≤255 chars), server saves
  first response and replays on retry, parameter mismatch errors, keys kept
  ≥24 h: https://docs.stripe.com/error-low-level
- OpenTelemetry generates/exports traces, metrics and logs but is **not** a
  backend — storage/visualisation/alerting chosen separately:
  https://opentelemetry.io/docs/what-is-opentelemetry/
- Sequencing (secure + backups first) **Verified as prioritisation advice**,
  with the caveat that pooling/indexes/pagination/timeouts/logging are cheap
  early wins, while horizontal scaling, load balancing, circuit breakers and
  full OTel are usually premature before measured need. "32 prompts" does not
  equal production-ready: each AI-made change needs tests, review and
  rollback, especially auth/RBAC/cookies/migrations/queues.

**Feeds:** A15, A17, A18, A19, A20, A21, A23, A24, A25, A26, A29, A30, A31,
A32, A33, A34, A35, A36, A37, A38, A39. Richest single source; converted into
deduplicated engineering tasks rather than 32 blind prompts.
