# Verification — claims checked against the internet (2026-12-27)

Every named tool, GitHub repo, Claude/Claude Code feature, plugin/skill/MCP
server, pricing/free-tier claim and quantitative claim in the 20 saves was
checked against official sources first (Anthropic/Claude docs, the tool's own
site/docs, the actual GitHub repo), then reputable secondary sources where
official pages were not returned. Checked **2026-12-27**; star counts, prices
and limits are volatile snapshots — re-check before budgeting or installing.

**Verdicts:** Verified · Partly true · Unverified · Misleading or false ·
Not found. Source IDs S01–S20 match [SOURCES.md](SOURCES.md); action IDs
A01–A46 match [ACTION_ITEMS.md](ACTION_ITEMS.md).

> **Scope:** this file checks the reels' claims, not JambaHR. Free-tier limits,
> Stripe pricing and Supabase Auth advice below describe the tools in general.
> For what applies here, see the reality check in [README.md](README.md).

## What changed after verification

1. **A01 rewritten around the real loading mechanism.** Claude Code reads
   `AGENTS.md` natively only since v2.1.277 *and only when no `CLAUDE.md`/
   `CLAUDE.local.md` exists*; otherwise import `@AGENTS.md` from CLAUDE.md.
   PRD/DESIGN_SYSTEM/ARCHITECTURE never auto-load. The reel template's
   `--yolo` rule is explicitly excluded.
2. **A09 upgraded Next → Now (web projects only).** Chrome Modern Web
   Guidance is official (Apache-2.0/CC-BY), one-command install — with a
   mandatory telemetry opt-out *before* first install. Timing counts become
   Now 10 · Next 26 · Later 6 · Explore-only 4.
3. **A05 gains a verified first step:** Anthropic's official read-only
   `claude-code-setup` recommender plugin. It recommends only; it does not
   install or "remove fluff".
4. **A08 downgraded in substance (stays Explore-only, default no).**
   OmniRoute's "unlimited / 1.6B free tokens" was retracted by the project
   itself (~117–135M recurring, shared pools counted once; another provider's
   model usually answers, not Claude).
5. **Ponytail corrected:** −54% lines in the author's small benchmark, not
   "54k fewer lines".
6. **Dead/moved installs fixed:** GSD original archived
   (`glittercowboy/get-shit-done` → `gsd-build/get-shit-done`, archived) →
   `open-gsd/gsd-core` (`npx @opengsd/gsd-core@latest`); Obsidian Skills
   `kepano/obsidian-skills` → `obsidianmd/obsidian-skills`; OmniRoute
   `diegosouzapw/OmniRoute` → `cheaper-inference/OmniRoute`; S12 owners
   corrected (`morluto/rea`, `Nutlope/hallmark`, `pbakaus/impeccable`,
   `mvanhorn/last30days-skill`, `D4Vinci/Scrapling`,
   `cathrynlavery/diagram-design`).
7. **A21 private-repo correction:** GitHub code/secret scanning is paywalled
   on private repos (Team/Enterprise add-ons); free private path is
   Dependabot (free everywhere) + TruffleHog/Gitleaks in Actions.
8. **A27 pooling is a mode decision, not a toggle:** Supabase transaction
   pooler (6543) breaks prepared statements/session state; session mode
   (5432) for persistent clients/migrations.
9. **A40 free-stack reality:** "free" tiers exist but a commercial launch
   costs ≈ $65/mo + payment percentages (Vercel Hobby is non-commercial only;
   Supabase free pauses, no backups; Resend 100 emails/day; Sentry 1 user).
   Stripe India pricing is 2%/3%/4.3% + 0.7% Billing, not 2.9%.
10. **All scaling/speed numbers reframed as illustrative** (10/100/1,000
    users, 800→50 ms, −80% DB load, Obscura 51 ms, Brotli 900→120 KB):
    measure on your own staging; vendor benchmarks are labelled as such.
11. **S14 "software factory" is a DIY pattern**, not a product (sponsored
    demo); A06 reframed accordingly with a human merge gate.
12. **A11/A12 stay gated:** Obscura is real but vendor-benchmarked with
    Chromium divergences and a stealth build; mobile-agent-testers is real
    and cheap per phone but needs a public repo for free runners, batches of
    6–10 to avoid exhausting a Claude plan window, and human triage.

## Claim table — Claude, plugins, skills, repos (S05, S08, S12, S17, S18)

| Claim | Source | Verdict | Evidence | Reference |
|---|---|---|---|---|
| claude-mem gives persistent memory | S05/S08/S17/S18 | Verified | Captures activity, compresses observations, injects context later; Apache-2.0; ~124k★ late Dec 2026; hooks/worker/storage/observer cost, telemetry reported default-on | https://github.com/thedotmack/claude-mem |
| taste-skill stops AI-slop design | S05/S17 | Partly true | Real design skill with browser gate; quality subjective/version-dependent | https://github.com/Leonxlnx/taste-skill |
| Impeccable improves frontend design; 24 commands | S05/S12/S17 | Verified, version-dependent | 24 commands + 62 detector rules in current sources; earlier 23 | https://github.com/pbakaus/impeccable |
| design-motion-principles for motion/components | S05 | Verified | Create/audit modes, MIT, ~1k★, small/staler than big design skills | https://github.com/kylezantos/design-motion-principles |
| agent-browser superior to Playwright | S05 | Partly true | Smaller agent snapshots for exploration; Playwright better for deterministic CI/WebKit | https://github.com/vercel-labs/agent-browser |
| Obsidian Skills 7K+★, by Obsidian CEO | S08 | Verified historically; moved | Now `obsidianmd/obsidian-skills`, MIT, ~58–60k★ Dec 2026 | https://github.com/obsidianmd/obsidian-skills |
| n8n-MCP knows all 1,084 nodes; production-ready workflows | S08 | Partly true | 1,084 was a period figure (later 1,396+); generated workflows need dev testing | https://github.com/czlonkowski/n8n-mcp |
| UI/UX Pro Max Feb: 16K+★, 50+ styles, 97 palettes, 57 fonts, 9 stacks | S08 | Partly true / historical | Dec 2026: 80/51 styles, 194 palettes, 74 fonts, 141 guidelines, 23 stacks | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| Claude-Mem 20K+★ in 2 days | S08 | Unverified | Repo/growth verified; exact 2-day history not established | https://github.com/thedotmack/claude-mem |
| GSD spec-driven phases; `npx get-shit-done-cc` | S08/S17 | Partly true; install outdated | Original archived Jun 2026; active `open-gsd/gsd-core`, `npx @opengsd/gsd-core@latest` | https://github.com/open-gsd/gsd-core |
| Awesome Claude Code 20K+★ directory | S08 | Verified historically | ~59k★ later 2026; list licence CC BY-NC-ND 4.0; inclusion ≠ safety audit | https://github.com/hesreallyhim/awesome-claude-code |
| Superpowers 28K+★, auto-enforces workflow, no config | S08/S17 | Verified historically; "no config" overstated | MIT, ~344k★ late Dec 2026; opinionated, token/process overhead | https://github.com/obra/superpowers |
| REA reverse-engineers apps to native binaries | S12/S17 | Verified with limits | `morluto/rea`, MIT; drives external disassemblers; rights limits; fake-copy trojan reported | https://github.com/morluto/rea |
| Ponytail "54k fewer lines, −20% cost" | S12 | Misleading or false as stated | Correct: −54% lines, −22% tokens, −20% cost, Haiku 4.5, 12 tasks, n=4, author-run | https://github.com/DietrichGebert/ponytail |
| Hallmark design/audit/study kills AI look | S12 | Verified | `Nutlope/hallmark`, MIT; study mode IP/copying risk | https://github.com/Nutlope/hallmark |
| Humanizer based on Wikipedia Signs of AI writing | S12/S17 | Verified | `blader/humanizer`, MIT; not a detector-bypass guarantee | https://github.com/blader/humanizer |
| Onyx formerly Danswer, self-hosted, 50+ connectors | S12 | Verified with licence caveat | MIT core + enterprise `ee/` licence; hosting/model costs | https://github.com/onyx-dot-app/onyx |
| UI/UX Pro Max Nov: 50+ styles, 161 palettes, 57 fonts, 99 guidelines | S12 | Verified historically; superseded | Older SKILL.md matches; Dec counts higher | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| Last 30 Days searches Reddit/X/YouTube/HN/GitHub, dated brief | S12/S17 | Verified, broader now | `mvanhorn/last30days-skill`, MIT; 15+ sources later; some need keys | https://github.com/mvanhorn/last30days-skill |
| Scrapling Python + MCP, stealth, adaptive | S12 | Verified | `D4Vinci/Scrapling`, BSD-3-Clause; ToS/legal risk remains user's | https://github.com/D4Vinci/Scrapling |
| Diagram Design 39 types, HTML/SVG/PNG, drawio/Mermaid | S12/S17 | Partly true / superseded | `cathrynlavery/diagram-design`, MIT; later 45 then 54 types | https://github.com/cathrynlavery/diagram-design |
| All S12 repos open source/free to clone | S12 | Partly true | Onyx EE, hosting, API/model costs, terms-bound scraping limit "free" | https://github.com/onyx-dot-app/onyx |
| S17 "30 best Claude plugins", 3,578,884 total stars | S17 | Partly true | 30 real popular repos in five rows; "best" is star curation; exact total unverified | https://www.instagram.com/reel/De9mZYXCGeB/ |
| S17 individual star counts | S17 | Partly true / volatile | Several conflict materially with a 2026-10-29 guide to the same 30 | https://www.instagram.com/reel/De9mZYXCGeB/ |
| Don't install all 30; pick one row, add one | S17 | Verified as sound advice | Overlap/context/hooks/competing methodologies make bulk install risky | https://www.instagram.com/reel/De9mZYXCGeB/ |
| OmniRoute 251 providers, 90+ free | S18 | Partly true historically; volatile | Dec README claimed 541 providers/140+ free offers | https://github.com/cheaper-inference/OmniRoute |
| OmniRoute 200+ free providers / unlimited usage | S18 | Misleading or false | Conflates total/free; own accounts/keys/quotas/terms; model often not Claude | https://github.com/cheaper-inference/OmniRoute |
| OmniRoute up to 1.6B free tokens/month | S18 | Misleading or false | Project retracted 1.62B Nov 2026; real recurring ~117–135M | https://github.com/cheaper-inference/OmniRoute |
| Headroom compresses context, same results, fewer tokens | S17/S18 | Partly true | Vendor: 21–57% fewer input tokens, 90%+ repetitive JSON/logs, little on prose | https://github.com/headroomlabs-ai/headroom |
| Claude Code Setup is official Anthropic plugin | S18 | Verified | `anthropics/claude-plugins-official`, one read-only skill, Apache-2.0 | https://github.com/anthropics/claude-plugins-official |
| Claude Code Setup removes useless fluff | S18 | Misleading or false | Skill does not create/modify files; recommendations only | https://github.com/anthropics/claude-plugins-official |
| Task Observer automatically improves skills in background | S18 | Partly true / misleading | Logs patterns, proposes updates for approval; needs trigger; CC BY 4.0 | https://github.com/rebelytics/one-skill-to-rule-them-all |
| Five S18 items are all "plugins" and free | S18 | Partly true | Gateway + memory + proxy + official plugin + meta-skill; costs/terms apply | https://www.instagram.com/reel/Dbn6ElTvw_W/ |

## Claim table — Claude Code features, guidance, browser, mobile testing (S01, S13–S16, S19)

| Claim | Source | Verdict | Evidence | Reference |
|---|---|---|---|---|
| Coding → problem-solving/system design; mental models; positioning | S01 | Unverified (opinion) | Creator takeaways; videos 1/3/4 not identified in post | https://www.instagram.com/p/DVDRkwiEpHb/ |
| Meta staff engineer Claude Code video exists | S01 | Verified (existence) | John Kim, ~46 min, 50 tips; third-party summaries, not Anthropic-endorsed | https://youtubecollector.com/v/how-i-use-claude-code-meta-staff-engineer-tips-mZzhfPle9QU |
| Modern Web Guidance official, v1.0 2026-11-10, `npx modern-web-guidance@latest install` | S13 | Verified | Chrome for Developers blog; cross-browser stewardship | https://developer.chrome.com/blog/modern-web-guidance-v1 |
| Modern Web Guidance repo/licence | S13 | Verified | `GoogleChrome/modern-web-guidance`; code Apache-2.0, content CC-BY 4.0; ~31,841★ ~2026-12-26 | https://github.com/GoogleChrome/modern-web-guidance |
| "250 modern web features" | S13 | Partly true (dated) | 250 at reel time, 212 in viral post, 284 current README; blog "200+" | https://github.com/GoogleChrome/modern-web-guidance |
| Eval pass rate 52%→92% | S13 | Partly true — vendor self-eval | Google tasks/graders; aggregate ~53→92; more tokens/time guided | https://developer.chrome.com/blog/modern-web-guidance-v1 |
| Menu task 1/25 → 25/25, 195 lines without skill | S13 | Unverified | Creator paired run, n=1 demo | https://www.instagram.com/reel/Dfw_8SEsf7G/ |
| #1 GitHub Trending in 48h; star/npm growth figures | S13 | Partly true / inconsistent | Reel graphic says #2; exact Nov figures unverified | https://www.instagram.com/reel/Dfw_8SEsf7G/ |
| Telemetry default-on, queries not prompts, `DISABLE_TELEMETRY=1` | S13 | Verified | README telemetry section; three documented opt-outs | https://github.com/GoogleChrome/modern-web-guidance |
| "Software factory" is a named product | S14 | Misleading or false | DIY `/factory` skill + 7 subagent files; Anthropic-sponsored demo | https://www.instagram.com/reel/Dehe37HiSdQ/ |
| Skills+subagents can run spec→build→review→escalate loop | S14 | Verified (mechanism) | Official docs: skills on-demand, subagents isolated context | https://code.claude.com/docs/en/features-overview |
| Opus 5.5/Sonnet tiering for factory roles | S14 | Partly true (dated) | Opus/Sonnet 5.6 launched 2026-12-21, same prices, new defaults | https://code.claude.com/docs/en/sub-agents |
| Obscura exists; Rust, open source, for agents | S15 | Verified | `h4ckf0r0day/obscura`, Apache-2.0, V8 + CDP, very active | https://github.com/h4ckf0r0day/obscura |
| Obscura ~43,000 stars | S15 | Verified approx. | 45,123 checked 2026-12-27, volatile | https://github.com/h4ckf0r0day/obscura |
| Obscura 51 ms vs Chrome ~500 ms, ~10× faster | S15 | Partly true — vendor benchmark | README table; independent 30-page test: Chrome shell faster wall-clock, Obscura less memory | https://github.com/h4ckf0r0day/obscura |
| "GitHub just killed Google Chrome" | S15 | Misleading or false | Headless engine only; Chromium divergences noted in README | https://github.com/h4ckf0r0day/obscura |
| Obscura inspired Cloudflare Kitesurf | S15 | Verified | Cloudflare blog cites Obscura as initial inspiration | https://blog.cloudflare.com/kitesurf |
| Obscura MCP with Claude Desktop | S15 | Verified (capability) | `obscura mcp`, 14 tools; pricing comparison is a use case; stealth build ToS flag | https://github.com/h4ckf0r0day/obscura |
| Four docs before prompting prevent guessing/drift | S16 | Partly true | Only instruction file auto-loads; other docs need pointers/imports | https://code.claude.com/docs/en/memory |
| AGENTS.md works for Claude Code/Cursor/Copilot | S16 | Verified with conditions | Claude Code ≥2.1.277 reads it only if no CLAUDE.md/CLAUDE.local.md; else `@AGENTS.md` import | https://code.claude.com/docs/en/memory |
| Template rule "Use --yolo…" | S16 | Misleading / unsafe | Bypass-permissions standing rule; excluded from A01 | https://www.instagram.com/reel/DezSD_iNcG7/ |
| mobile-agent-testers: 20 agents, simulators/emulators, persona reports | S19 | Verified | `pierridotite/mobile-agent-testers`, MIT; repo warns non-deterministic, keep non-blocking | https://github.com/pierridotite/mobile-agent-testers |
| LocalSend 46 distinct bugs in 69 min, 20 phones | S19 | Verified as repo self-report | 103 reports hand-grouped to 46; $4.62 model usage | https://github.com/pierridotite/mobile-agent-testers |
| $0.15–$0.55 per phone model cost | S19 | Verified (repo-measured) | Median $0.27, p90 $0.48; ~$0.14 after Dec cuts; caps ≤$3/agent | https://github.com/pierridotite/mobile-agent-testers |
| "GitHub's free runners" for 20 agents | S19 | Partly true | Free standard runners public repos only; private macOS $0.062/min after included compute; 5 concurrent macOS on Free | https://docs.github.com/en/actions/reference/runners/github-hosted-runners |
| Claude subscription absorbs 20 parallel agents | S19 implied | Partly true | Repo FAQ: 5-hour window can exhaust in ~15 min; batch 6–10 | https://code.claude.com/docs/en/sub-agents |

### Official Claude Code facts embedded in A01/A06/A12

- Fresh context each session; persistence is files: `CLAUDE.md` (you write)
  plus auto memory (Claude writes, per-repo; first 200 lines/25KB of
  `MEMORY.md` load at start when on). Scopes: managed policy → user
  `~/.claude/CLAUDE.md` → project `./CLAUDE.md` or `./.claude/CLAUDE.md` →
  local `./CLAUDE.local.md` (gitignore it). Parent dirs load at launch,
  subdirectory files on demand. Same pattern for AGENTS.md.
  https://code.claude.com/docs/en/memory
- AGENTS.md native since v2.1.277, default `claude-md-or-agents-md`: loads
  only when no CLAUDE.md/CLAUDE.local.md in working directory or above. Both
  files: use `@AGENTS.md` import or `/config` Project instructions
  `claude-md-and-agents-md`. Verify via `/context all` or `/memory`.
- Keep instruction files under ~200 lines. Imports (≤4 hops) do not save
  context. Instruction files are context, not enforcement — hooks/permissions
  in `.claude/settings.json` enforce. Path rules: `.claude/rules/` with
  `paths:` frontmatter. `/init` drafts CLAUDE.md from the codebase.
- Skills (`.claude/skills/<name>/SKILL.md`) load on demand; subagents
  (`.claude/agents/*.md`) have isolated context, own prompt/tools/model, and
  count toward the same usage limits; hooks are the enforcement layer; MCP
  (`.mcp.json`) connects external tools; plugins bundle
  skills/hooks/subagents/MCP. https://code.claude.com/docs/en/features-overview
- Plans: Pro $20/mo includes Claude Code; 5-hour + 7-day usage windows shared
  with chat; API is per-token. `/usage` shows tokens/cost attribution.
  https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan

## Claim table — stacks, pricing, learning repos, launch (S02, S04, S06, S09, S11)

| Claim | Source | Verdict | Evidence | Reference |
|---|---|---|---|---|
| The Algorithms: DSA in many languages | S02 | Verified | Org of per-language repos; licence varies (MIT/GPL-3.0) | https://github.com/TheAlgorithms |
| Tech Interview Handbook for interview prep | S02 | Verified | `yangshun/tech-interview-handbook`, ~144,106★, MIT | https://github.com/yangshun/tech-interview-handbook |
| Project Based Learning curated tutorials | S02 | Verified | `practical-tutorials/project-based-learning`, ~292k★, MIT | https://github.com/practical-tutorials/project-based-learning |
| Front-End-Checklist launch essentials | S02 | Verified | `thedaviddias/Front-End-Checklist`, ~75k★, ~385 rules + MCP server | https://github.com/thedaviddias/Front-End-Checklist |
| sindresorhus/awesome index of awesome lists | S02 | Verified | ~544k★, CC0-1.0 | https://github.com/sindresorhus/awesome |
| Developer Roadmaps study paths | S02 | Verified, licence-restrictive | `kamranahmedse/developer-roadmap`, ~371.5k★; link only, do not copy | https://github.com/kamranahmedse/developer-roadmap |
| Awesome Cheatsheets quick references | S02 | Verified | `LeCoupa/awesome-cheatsheets`, ~46,805★, MIT | https://github.com/LeCoupa/awesome-cheatsheets |
| Free Programming Books free books/podcasts/courses | S02 | Verified | `EbookFoundation/free-programming-books`, CC-BY-4.0, ~10,900 links | https://github.com/EbookFoundation/free-programming-books |
| Launch checklist areas are the right pre-ship checks | S04 | Partly true | Six sound areas; omits backups/monitoring/deliverability/deletion/store review | https://www.instagram.com/reel/DWtiImTD6_C/ |
| Submit to Google Search Console, SEO basics | S04 | Verified | Verify ownership, sitemap is a hint not guarantee, monitor indexing | https://developers.google.com/search/docs/monitor-debug/search-console-start |
| Test payment success/failure + subscription lifecycle | S04 | Verified | Stripe sandboxes/test clocks; RevenueCat Test Store/sandboxes | https://docs.stripe.com/billing/testing |
| Claude for coding $20/mo | S06 | Verified | Pro $20/mo includes Claude Code; 5-hour + weekly limits | https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan |
| Namecheap domain $12/year | S06 | Partly true | $12.08 first-year sale; renewal $19.98/yr + $0.20 ICANN | https://www.namecheap.com/domains/ |
| Stripe 2.9% per transaction | S06 | Partly true; wrong for India | US 2.9% + $0.30; India 2%/3%/4.3% + conversion, Billing +0.7% | https://stripe.com/in/pricing |
| Ten stack services simply "FREE" | S06 | Partly true | Real free tiers, all capped/conditional (table below) | https://www.instagram.com/reel/DVv4rJ-gAst/ |
| Overall "~$20/mo" free stack | S06 | Partly true | Prototype yes; commercial floor ≈ $65/mo + % fees | https://www.instagram.com/reel/DVv4rJ-gAst/ |
| Claude Code + Figma MCP dev setup | S09 | Verified, paywall nuance | Official MCP; free seats ~20 calls/mo, real use needs paid Dev/Full seat | https://help.figma.com/hc/en-us/articles/39252411778583-Figma-MCP-server-FAQs |
| Kiro because of free credits | S09 | Verified | Free 50 credits/mo, limited models; Pro $20/mo = 1,000 | https://kiro.dev/pricing |
| Supabase/PostHog/RevenueCat/React Native complete mobile stack | S09 | Partly true | Each fits its slot; omits auth/crash/CI/store fees/push/email | https://www.revenuecat.com/pricing |
| Repo `yihui-dev/awesome-opus5-5-videos` exists | S11 | Verified | Viral Opus 5.5 videos + creator prompts; MIT per listing | https://github.com/yihui-dev/awesome-opus5-5-videos |
| "Over 500 prompts" | S11 | Verified, grown | README snapshot 703 prompts, 418 remakes | https://github.com/yihui-dev/awesome-opus5-5-videos |
| "Future of AI video" / steal exact prompts | S11 | Partly true / hype | Code-generated animation, not text-to-video; prompts are creators' work | https://github.com/yihui-dev/awesome-opus5-5-videos |
| Free Claude Code masterclass via comment | S11 | Unverified | CTA exists; content/delivery not checked | https://www.instagram.com/reel/DeQWqNXOa72/ |

### Service free-tier table (checked 2026-12-27, volatile)

| Service | Free tier key limits | Catch | Official reference |
|---|---|---|---|
| Claude / Claude Code | No free Claude Code; Pro $20/mo includes it | 5-hour + weekly limits shared with chat; Max/Ultra higher; API per-token | https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan |
| Supabase | 2 active projects; 500 MB DB; 50,000 MAU auth; 1 GB storage; 5 GB egress | **Pauses after 1 week inactivity; no automatic backups**; Pro from $25/mo | https://supabase.com/pricing |
| Vercel Hobby | 100 GB transfer, 1M function invocations/mo, 200 projects | **Personal/non-commercial only**; no overage purchase; Pro $20/mo | https://vercel.com/pricing |
| GitHub | Unlimited public/private repos; 2,000 Actions min/mo private | Private feature limits; public standard runners free | https://github.com/pricing |
| Namecheap .com | $12.08 first year (sale) | Renewal $19.98/yr + $0.20 ICANN | https://www.namecheap.com/domains/ |
| Stripe | No setup/monthly fee; sandbox free | India 2%/3%/4.3% + 2% conversion; Billing +0.7% | https://stripe.com/in/pricing |
| UptimeRobot | 50 monitors, 5-min interval, 1 status page | No SSL/API/DNS monitors on free; 3-mo retention | https://uptimerobot.com/pricing |
| Clerk | 50,000 monthly retained users/app, unlimited apps | No MFA/passkeys/SSO, branding, 7-day sessions; Pro $25/mo | https://clerk.com/pricing |
| Cloudflare | DNS/CDN/SSL/DDoS free; Workers 100k req/day | Advanced WAF/support on paid plans | https://www.cloudflare.com/plans |
| Sentry | 5,000 errors/mo | **1 user only**; Team $26/mo annual | https://sentry.io/pricing |
| Resend | 3,000 emails/mo, 3 domains | **100 emails/day cap**; Pro $20/mo = 50k | https://resend.com/pricing |
| PostHog | 1M events/mo, 5k replays, 100k exceptions, unlimited members | 1 project, 1-yr retention free; set billing limits | https://posthog.com/pricing |
| Pinecone Starter | 2 GB, 2M write / 1M read units/mo, 5 indexes | **AWS us-east-1 only**; paid minimums after | https://www.pinecone.io/pricing |
| RevenueCat | Free to $2,500 monthly tracked revenue, all features | Then 1% of all MTR; store fees still apply; web Billing unsupported for India-based customers | https://www.revenuecat.com/pricing |
| Figma MCP | Remote server any seat; View/Collab ~20 calls/mo | Real use needs paid Dev/Full seat | https://help.figma.com/hc/en-us/articles/39252411778583-Figma-MCP-server-FAQs |
| Kiro | 50 credits/mo, limited models | No add-on credits free; Pro $20/mo = 1,000 | https://kiro.dev/pricing |
| React Native | Free, open source | Costs are builds/CI, store accounts/fees, native maintenance | https://reactnative.dev |

## Claim table — security, scaling, production readiness (S03, S07, S10, S20)

| Claim | Source | Verdict | Evidence | Reference |
|---|---|---|---|---|
| ZAP free/open-source, Docker, crawls + actively scans | S03 | Verified, naming update | Now ZAP by Checkmarx, Apache-2.0; baseline/full/API packaged scans | https://www.zaproxy.org/getting-started/ |
| Run ZAP on staging, fix before production | S03 | Verified, safety-critical | Active scan can create/modify/delete data; permission required | https://www.zaproxy.org/faq/is-there-any-danger-when-scanning-with-zap-against-a-live-website-e-g-create-delete-update-corrupt-data/ |
| ZAP "tests for the Top 10", report shows exact vulns | S03 | Partly true | Misses broken access control/IDOR/logic flaws; clean scan ≠ secure | https://www.zaproxy.org/docs/docker/about/ |
| Burp tamper user/tenant/role to test authorisation | S03 | Verified | Community proxy + Repeater sufficient | https://portswigger.net/burp/communitydownload |
| Burp simply free for this workflow | S03 | Partly true | Community: no scanner/project files, throttled Intruder; Pro paid | https://portswigger.net/burp/communitydownload |
| Tampered IDs working ⇒ RLS/authorisation not protecting | S03 | Verified principle | RLS presence ≠ per-object checks on every path, esp. service-role | https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html |
| Snyk/GitHub scanning in CI, every push scanned | S03 | Partly true, plan-gated | GitHub code/secret scanning free public, paid private; Dependabot free everywhere | https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security |
| TruffleHog checks every PR for secrets | S03 | Verified feasible | OSS AGPL-3.0, 800+ secret types, live-key verification | https://github.com/trufflesecurity/trufflehog |
| Continuous security; firms use same tools; $50k pen test | S03 | Partly true; figure unverified | Expertise/scope/reporting are what firms sell | https://www.instagram.com/reel/DZQU76-x-1G/ |
| Scaling cliff 10 fine / 100 slow / 1,000 dead | S07 | Unverified, illustrative | No workload/infra/benchmark | https://www.instagram.com/reel/DXwtOTDA-gx/ |
| Query 50 ms @100 rows → 30 s @100,000 rows | S07 | Unverified, illustrative | Directional for unindexed scans; magnitude varies | https://www.instagram.com/reel/DXwtOTDA-gx/ |
| Indexes, caching, async queues, load testing help scale | S07 | Verified practices | Standard engineering; see A23/A26/A28/A30 | https://redis.io/docs/latest/develop/use-cases/cache-aside/ |
| 50 requests exhaust DB; pooling shares 10 connections | S10 | Partly true | Assumes no app pool/low max_connections; Supavisor on every project | https://supabase.com/docs/guides/database/connecting-to-postgres |
| Supabase pooling built in; one config change | S10 | Partly true / misleading | Transaction (6543) vs session (5432); prepared statements/session state break in transaction mode | https://supabase.com/docs/guides/database/connecting-to-postgres |
| Caching 800→50 ms, DB load −80% | S10 | Unverified, illustrative | Depends on hit rate/cacheability; needs TTL/invalidation | https://redis.io/docs/latest/develop/use-cases/cache-aside/ |
| Cache anything not changing every second (Redis/Upstash/memory) | S10 | Partly true | Tenant-scoped keys, stampede protection; in-memory is per-instance | https://redis.io/docs/latest/develop/use-cases/cache-aside/ |
| k6/Artillery free, 30-min setup, 100 concurrent users | S10 | Partly true | k6 OSS AGPL-3.0 free; cloud paid; Artillery licence unverified here; 100 VU is a smoke test | https://github.com/grafana/k6 |
| S20 Fast set (Redis, debounce, lazy-load, WebP, pagination, N+1, Brotli) | S20 | Verified practices, caveats | Brotli text-only/HTTPS; lazy-load below fold only; pagination caps/cursor | https://web.dev/articles/defining-core-web-vitals-thresholds |
| S20 animation numbers (0.02 s cache, Brotli 900→120 KB, 17→1) | S20 | Unverified, illustrative | No source data; 87% Brotli only for highly compressible text | https://www.instagram.com/reel/DhVvJr-RRra/ |
| Skeleton/optimistic/CLS/responsive/empty/transitions | S20 | Verified UX practices | CLS good ≤0.1, LCP ≤2.5 s at p75; optimistic needs rollback | https://web.dev/articles/defining-core-web-vitals-thresholds |
| Argon2id password hashing | S20 | Verified, parameters matter | OWASP min 19 MiB, t=2, p=1; managed auth ⇒ verify provider instead | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html |
| Server-side keys, RBAC, SQLi prevention, rate limiting, secure cookies | S20 | Verified | Parameterised queries; Secure/HttpOnly/SameSite; 429 + Retry-After | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html |
| Horizontal scaling, queue, stateless, LB, circuit breakers, idempotency; "million users" | S20 | Verified patterns; million unverified | Idempotency Stripe model; breaker needs fallback | https://docs.stripe.com/error-low-level |
| Backups, structured logging, OpenTelemetry, timeouts, tests, rollbacks, p95 | S20 | Verified practices | OTel is not a backend; backups proven only by restore | https://opentelemetry.io/docs/what-is-opentelemetry/ |
| Sequence secure + backups first, then fast, scale later | S20 | Verified prioritisation | Cheap wins early; LB/breakers/full OTel usually premature | https://www.instagram.com/reel/DhVvJr-RRra/ |

## Repo registry — every other named repo/tool (S17 rows + remaining)

Install lines are orientation only; re-check the README before running
anything. "Risk" = permissions/side effects to audit under A05, not a safety
verdict. Stars checked 2026-12-27, volatile.

| Repo | What it does · licence · activity | Install brief | Permissions / risks |
|---|---|---|---|
| `mattpocock/skills` | Engineering skills · MIT · ~358k★ | Skills/plugin per README | Opinionated workflow; scripts/hooks in some skills; pick subset |
| `affaan-m/ECC` | Large harness: skills/agents/hooks/memory/security · MIT · ~329k★ | Plugin/skills per README | Very large surface; audit hooks/scripts; context bloat; overlaps Superpowers |
| `multica-ai/andrej-karpathy-skills` | Single CLAUDE.md rules · **no LICENSE found** · ~243k★, stale | Copy per README | Licence ambiguity; not by Karpathy |
| `addyosmani/agent-skills` | Lifecycle skills/commands · MIT · ~119–127k★ | Marketplace / skills add | Workflow overlap; context cost |
| `Graphify-Labs/graphify` | Code/docs knowledge graph · Apache-2.0 · ~159–164k★ | `pip install graphifyy` (double-y) | Git hook/watch; paid cloud upsell; wrong PyPI name risk |
| `Panniantong/Agent-Reach` | Read/search X/Reddit/YouTube · MIT · ~112–119k★ | Per README | **Copies browser logins/cookies** for some sites; secondary account only |
| `Egonex-AI/Understand-Anything` | Codebase knowledge graph/tour · MIT · ~93–97k★ | Plugin/skills per README | First run token-heavy; generated map may be wrong |
| `career-ops-hq/career-ops` | Job scoring, CV tailoring · MIT · ~83–90k★ | Per README | CV/personal data to model provider; verify listings |
| `garrytan/gstack` | Virtual startup team roles · MIT · ~143–146k★ | Clone + `./setup` or plugin | Setup script, browser QA, broad permissions |
| `JuliusBrussee/caveman` | Terse output + proxy/compression · Apache-2.0 (Dec) · ~126–129k★ | Marketplace / skills add | Readability loss; proxy layer; author-measured savings |
| `bmad-code-org/BMAD-METHOD` | Agile agent roles/process · licence field blank/NOASSERTION · ~56–57k★ | `npx bmad-method install` | Heavy process; many artefacts |
| `tt-a1i/archify` | Interactive technical diagrams · Apache-2.0 · ~97–107k★ | Skills install | Prompt install reading remote llms.txt = higher risk |
| `hugohe3/ppt-master` | Docs to editable PowerPoint · MIT · ~78–84k★ | Marketplace + Python reqs | Dependencies, external assets/fonts; verify accuracy |
| `anthropics/skills` | Anthropic example/document skills · per-skill licences · ~207–212k★ | `/plugin marketplace add anthropics/skills` | Document skills run scripts; official ≠ production-supported |
| `OpenMontageInc/OpenMontage` | Agentic video pipelines · **AGPL-3.0** · ~85–87k★ | Clone + `make setup` | AGPL obligations, media/API costs, asset rights |
| `heygen-com/hyperframes` | HTML-to-MP4 rendering · Apache-2.0 · ~93–98k★ | Marketplace / skills add | Rendering deps, media rights, compute cost |
| `ayghri/i-have-adhd` | Action-first output format · MIT · ~66–68k★ | Marketplace / skills add | Optional always-on hook; own eval gate reportedly failed |
| `coreyhaines31/marketingskills` | 53 marketing skills · MIT · ~66–68k★ | Skills add subset | Partner MCP/API terms separate; claims need evidence |
| `cheaper-inference/OmniRoute` | Multi-provider AI gateway · MIT · ~96k★ | `npm install -g omniroute` / Docker | Stores provider keys; prompts/code to chosen provider; harden dashboard |
| `rebelytics/one-skill-to-rule-them-all` | Task Observer meta-skill · CC BY 4.0 · ~4.1k★ | Skills add task-observer | Observation log sensitivity; proposals need approval |
| `GoogleChrome/modern-web-guidance` | Modern web platform guidance skill · Apache-2.0/CC-BY · ~31.8k★ | `npx modern-web-guidance@latest install` | **Telemetry default-on**; opt out first |
| `h4ckf0r0day/obscura` | Rust headless agent browser · Apache-2.0 · ~45k★ | Per README; `obscura mcp` | Stealth build ToS risk; Chromium divergences |
| `pierridotite/mobile-agent-testers` | 20-agent mobile testing · MIT | Template repo + plugin | Public repo for free runners; plan-window burn; triage |
| `yihui-dev/awesome-opus5-5-videos` | Opus 5.5 video prompts · MIT per listing | Read/bookmark | Creators' prompts; attribution, no verbatim reuse |
| `grafana/k6` | Load testing · AGPL-3.0 | Per README/CI | Never load-test prod/third parties without permission |
| `trufflesecurity/trufflehog` | Secret scanning · AGPL-3.0 | Actions/pre-commit | Rotate verified secrets; no OSS dashboard |

## Gaps and limits of this verification

- S01 videos 1/3/4 creators and URLs are comment-gated — **Not found** from
  the post itself; treated as opinion.
- S13 exact November star/npm figures and trending rank could not be
  independently reproduced; S17 exact star snapshot likewise.
- S14 factory reliability beyond the sponsored demo: **Unverified**.
- S11 masterclass content: **Unverified** (DM-gated).
- Artillery licensing, Burp Professional and Snyk current prices, and
  Anthropic API list prices were only secondary-sourced in this pass — verify
  on vendor pages before stating them. No price in these docs depends on them.
- Star counts move fast in this niche (several repos gained tens of thousands
  within weeks); every count above is a 2026-12-27 snapshot, not a quality
  signal.
