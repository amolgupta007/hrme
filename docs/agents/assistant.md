# AI assistant

> Covers: chat route, tools, help articles, document Q&A, budgets. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## AI Assistant (`/dashboard/*` floating button) — Phase 1 shipped 2026-05-18

Read-only, plan-tier-gated chat assistant. Floating button on dashboard, side-panel chat, role-aware suggested prompts. Tool-augmented: `app_help_search` / `app_help_get_steps` / `app_help_get_route` deliver step-by-step how-to answers with "Take me there →" deep-links; `docs_search` / `docs_get_chunk` / `docs_list_recent` answer from the org's company-wide documents (Phase 2). Backed by 25 markdown help articles + tenant doc chunks indexed into pgvector via Voyage `voyage-3-large` embeddings. Full plan in `docs/planning/ai-hr-assistant-plan.md`; phase plans under `docs/superpowers/plans/`.

**Phase progression:**
- **Phase 0** (shipped 2026-05-18) — foundation: stub route, UI shell, plan-tier helpers, migration 022 (4 conversation tables).
- **Phase 1** (shipped 2026-05-18) — how-to assistant: pgvector + `app_help_chunks`, Voyage embeddings, `app_help_*` tools, 25 articles, persistence + rate limit (30/hr), org-level `assistant_enabled` flag.
- **Phase 2** (shipped 2026-05-20) — tenant document Q&A: `doc_chunks` table + `match_doc_chunks` RPC, text extraction (unpdf + mammoth), ingestion on upload via `waitUntil` + backfill script + reconcile cron, `docs_search`/`docs_get_chunk`/`docs_list_recent` tools (company-wide-only, org-scoped, ack-aware), prompt-injection `<source>` directive, doc citations + acknowledgment banner, per-org `assistant_tenant_docs_enabled` toggle.
- **Phase 3** (PARKED — see `docs/planning/ai-hr-assistant-phase-3-parked.md`) — structured data tools (`data_employees_find`, `data_leaves_balance`, etc., all role-scoped via `reporting_manager_id`). Per-org `assistant_tenant_data_enabled` toggle (still stubbed "coming soon" in settings). Build only when required.
- **Phase 4** (shipped 2026-05-21) — conversation history (list/search/load/delete, per-user), per-message 👍/👎 feedback (ordinal-keyed), founder analytics at `/superadmin/assistant`, monthly INR budget caps (402 enforcement + soft/hard alerts), PII-redaction retention cron. Plus quick-win: system prompt personalised with real org + employee name.
- **Phase 5** (built then reverted 2026-06-06) — proactive insights. Code shipped to main 2026-05-25 (`437c98b`), then reverted in `bc8b862` per user feedback ("don't like it"). Live Supabase `assistant_insights` table left in place (empty, idle — drop later if desired). Planning + design docs preserved as historical reference under `docs/superpowers/`. See `docs/superpowers/plans/2026-06-06-ai-hr-assistant-phase-5-rollback.md` for the rollback record. **No write tools, ever** (OQ-9).

**Decision log (§7 of planning doc)**: 14 locked decisions. Notable:
- Read-only forever — no write tools, ever (OQ-9).
- Vercel AI Gateway with `anthropic/claude-sonnet-4-6` model strings (OQ-4).
- Voyage `voyage-3-large` embeddings (1024-dim) for RAG (OQ-3).
- Supabase Pro upgraded for pgvector (OQ-1) — done 2026-05-18.
- Floating button only — no Cmd+K, no sidebar entry (OQ-2).
- Business unlimited + Growth 30/mo preview + Starter locked (OQ-5).
- 14d raw → 76d PII-redacted → 90d hard-delete retention (OQ-8, Phase 4 cron).
- Hourly rate limit: 30 user-messages/hour, counted via `assistant_messages` join.
- Per-org `assistant_enabled` flag (`organizations.settings.assistant_enabled`) — admin opt-in. Combined with `NEXT_PUBLIC_ASSISTANT_ENABLED` client flag.
- shadcn CLI for new UI primitives (OQ-14).

**Migrations**: 022 (Phase 0 — conversations/messages/tool_calls/feedback), 023 (Phase 1 — pgvector + `app_help_chunks`), 024 (Phase 1 — `match_help_chunks` RPC), 025 (Phase 2 — `doc_chunks` + `documents.index_status/indexed_at/index_error`), 026 (Phase 2 — `match_doc_chunks` org-scoped RPC), 027 (Phase 4 — `assistant_budget` + `assistant_messages.created_at` index).

**Article corpus is at 55** (as of 2026-06-10). The route-registry integrity test in `tests/assistant/help-loader.test.ts` enforces symmetry between `src/lib/assistant/help/articles/` files and `src/lib/assistant/route-registry.ts` entries — bump the `toBe(N)` count when adding articles, and add a `route_registry.ts` entry whose key matches the article's `id` frontmatter. **After merging any article add/edit, run `npm run embed:help` on production** to rebuild `app_help_chunks` via Voyage; otherwise the assistant serves the stale corpus indefinitely.

**Crons**: `/api/cron/assistant-doc-reindex` (daily 6:00 UTC — Phase 2 doc reconcile), `/api/cron/assistant-redact` (daily 7:00 UTC — Phase 4 PII redaction + 90d delete).

**Per-org scope toggles** (`organizations.settings`): `assistant_enabled` (master, Phase 1), `assistant_tenant_docs_enabled` (Phase 2 — gates `docs_*` tools), `assistant_tenant_data_enabled` (Phase 3 — not yet wired). All default false; admin opts in per scope from Settings → AI Assistant.

**Doc ingestion scripts**: `npm run backfill:docs` (index existing company-wide docs), reconcile cron `/api/cron/assistant-doc-reindex` (daily 6am UTC, retries null/failed/pending). Upload-time ingest is the primary path (`waitUntil`).

**Env vars required**: `ANTHROPIC_API_KEY` (the chat model — `src/app/api/assistant/chat/route.ts` calls Anthropic directly via `@ai-sdk/anthropic`, NOT the Vercel AI Gateway; see gotcha #62 for why the gateway was dropped 2026-06-27), `VOYAGE_API_KEY` (server-only, RAG embeddings), `NEXT_PUBLIC_ASSISTANT_ENABLED=true` (client-side master switch). `AI_GATEWAY_API_KEY` is now vestigial.

**To enable for an org**: `update organizations set settings = settings || '{"assistant_enabled": true}'::jsonb where clerk_org_id = '...';`

**To rebuild the help index after editing articles**: `npm run embed:help` (wipes + rebuilds `app_help_chunks` via Voyage; ~30s for 25 articles).

**Migration 022** adds four tables: `assistant_conversations`, `assistant_messages`, `assistant_tool_calls`, `assistant_feedback`. RLS on all four (advisory — service-role bypasses per gotcha #5).

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#60** **AI Assistant feature gating**: Floating chat button on `/dashboard/*` gated on `NEXT_PUBLIC_ASSISTANT_ENABLED` (client env flag) AND `canUseAssistant()` in `src/lib/assistant/permissions.ts`. Plan-tier matrix: Starter locked, Growth 30 questions/month preview, Business unlimited (subject to monthly INR budget cap planned for Phase 4). Read before adding new entry points or tools.
- **#61** **AI Assistant route registry must stay in sync**: Every new `/dashboard/*` page added from Phase 1 onward needs an entry in `src/lib/assistant/route-registry.ts` AND a markdown article in `src/lib/assistant/help/articles/` (directory created in Phase 1). Enforced by vitest integrity test (`tests/assistant/route-registry.integrity.test.ts`) + ESLint rule (added in Phase 1). Skipping these = stale how-to answers from the assistant.
- **#62** **AI SDK v6 is `streamText` with a provider model object, not a plain string**: `streamText({ model: anthropic("claude-sonnet-4-6"), ... })` — passing a bare string fails type check. The assistant calls Anthropic **directly** via `@ai-sdk/anthropic` (model object reads `ANTHROPIC_API_KEY`). It does **NOT** use the Vercel AI Gateway anymore — `gateway("anthropic/...")` was removed 2026-06-27 because Vercel now paywalls AI-Gateway BYOK behind paid gateway credits, which 403'd every chat request (`GatewayInternalServerError: BYOK is available only with paid credits`). `AI_GATEWAY_API_KEY` is now vestigial for the assistant. If re-adding the gateway, the team must hold gateway credits. The client uses `useChat` from `@ai-sdk/react@3` which does NOT have `input` / `handleSubmit` / `isLoading` — manage input state yourself and call `sendMessage({ text })`. Route returns `result.toUIMessageStreamResponse()` (not `toDataStreamResponse()`).
- **#63** **AI SDK v6 `tool()` uses `inputSchema`, not `parameters`** and `convertToModelMessages` is async — `messages: await convertToModelMessages(body.messages)`. The `onFinish` callback usage fields are `inputTokens` / `outputTokens` (NOT v3/v4's `promptTokens`/`completionTokens`). Tool parts in `UIMessage.parts` arrive as `DynamicToolUIPart` when `useChat` doesn't pre-register tool types — use the SDK helpers `isToolUIPart(p)` + `getToolName(p)` instead of hand-rolled discriminators. State machine: `input-streaming → input-available → output-available | output-error | output-denied`.
- **#64** **Help articles align with ROUTE_REGISTRY by id↔route_key**: every `.md` in `src/lib/assistant/help/articles/` has frontmatter `id` matching its filename AND `route_key` matching a key in `ROUTE_REGISTRY`. Loader throws on missing required fields. Numbered-step parser only catches `^\s*\d+\.\s+` — bullets, en-dashes, and nested lists are silently ignored. Run `npm run embed:help` after authoring or editing articles — it wipes and rebuilds `app_help_chunks` via Voyage. Re-run is monolithic (not incremental) — fine for ~25 articles; incremental indexing is a Phase 1.5 nice-to-have.
- **#66** **Anthropic rejects dots in tool names** — pattern `^[a-zA-Z0-9_-]{1,128}$`. ALL assistant tools use underscores: `app_help_search`, `docs_search`, etc. Never name a tool `foo.bar` — the Gateway call 500s with a cryptic `tools.0.custom.name` schema error.
- **#67** **Document Q&A indexes company-wide docs ONLY** (v1). `ingestDocument` early-returns `unsupported` for any doc with `is_company_wide=false`. Personal docs (contracts, ID proofs, tax, payslips) are NEVER embedded. `docs_*` tools re-filter by `is_company_wide=true` AND `org_id` at query time — two layers.
- **#68** **Doc ingestion is non-blocking via `waitUntil`** (`@vercel/functions`). `uploadDocument` fires `ingestDocument(id)` through `waitUntil` so the upload returns instantly while embedding runs in the background (survives function freeze). The daily `/api/cron/assistant-doc-reindex` cron is the safety net for failures. Scanned/image PDFs degrade to `index_status='unsupported'` (no OCR in v1) — never crash the upload.
- **#70** **After editing help articles OR re-indexing docs, run the right script**: `npm run embed:help` rebuilds `app_help_chunks`; `npm run backfill:docs` (re)indexes company-wide documents into `doc_chunks`. Both need `VOYAGE_API_KEY` in `.env.local`. Doc re-index is idempotent (wipes a doc's chunks before re-inserting).
- **#71** **Assistant budget is an IST-month rollup, enforced as HTTP 402** (distinct from 429 rate-limit). `checkBudget()` gates BEFORE `streamText`; `recordUsage()` accrues `assistant_budget.cost_inr_paise` in `onFinish` (best-effort, never blocks the stream). Caps: ₹500 Growth / ₹2000 Business (`PLAN_BUDGET_PAISE` in `pricing.ts`), per-org override via `assistant_budget.hard_cap_inr_paise`. cap=0 (starter/unset) never blocks. Token→INR via `tokensToInrPaise` (USD rate card × 86 × 100). Soft alert at 80%, hard pause at 100% — each email fires exactly once (guarded by `soft_alert_sent_at`/`hard_paused_at`).
- **#72** **Feedback is keyed by ORDINAL, not message id** — the streamed `UIMessage.id` (client) ≠ persisted `assistant_messages.id` (server). `submitFeedback({conversationId, assistantIndex, rating})` resolves the Nth assistant message in the conversation (ordered by created_at) to the real row id, then upserts `assistant_feedback` (unique on message_id+user_employee_id, so re-rating updates). `assistant-chat.tsx` computes `assistantIndex` in the message map.
- **#73** **Conversation history loads via re-mount** — `assistant-panel.tsx` holds `conversationId` in state; selecting a past conversation sets it + `initialMessages` (text-only reconstruction) and `<AssistantChat key={conversationId}>` forces a clean re-mount. Tool chips/citations do NOT re-render for historical messages (text only) — acceptable for v1 viewing. History/get/delete are per-user, ownership-checked by `employeeId`.
- **#74** **PII-redaction cron `/api/cron/assistant-redact`** (daily 7:00 UTC): redacts `assistant_messages.content` older than 14d (sets `pii_redacted=true`), deletes `assistant_conversations` (messages cascade) not updated in 90d. `redactPII()` is idempotent (its tokens `<EMAIL>`/`<PHONE>`/`<AMOUNT>`/`<NUMBER>` don't re-match). Batched at 500/run. Bearer `CRON_SECRET`.
