# Social agent

> Covers: founder-only LinkedIn automation. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Social Agent (`/superadmin/social`) — Single-Tenant LinkedIn

Founder-only LinkedIn content automation for JambaHR's own company page. Lives under `/superadmin` (cookie-auth via `SUPERADMIN_SECRET`), not `/dashboard`. Disabled by default — set `SOCIAL_AGENT_ENABLED=true` in env to activate.

**Pipeline**: cron → Claude generates caption + image prompt → Cloudflare Flux Schnell renders image → upload to `social-media-images` Supabase Storage bucket → row inserted in `social_posts` with `status='pending_approval'` → email digest to `amol@jambahr.com` → founder reviews/edits in `/superadmin/social/<id>` → on approve, post pushed to Buffer queue → publish-check cron transitions `scheduled` → `published` (or `failed`).

**Tables** (migration `008_social_agent.sql`): `social_themes` (6 seeded topics, oldest-`last_used_at` rotation), `social_posts` (lifecycle: `pending_approval`/`approved`/`scheduled`/`publishing`/`published`/`failed`/`rejected`), `social_agent_runs` (forensics + theme rotation guard).

**Storage bucket**: `social-media-images` (public-read, JPEG, one image per post id).

**Buffer integration**: `src/lib/social/buffer.ts` calls Buffer GraphQL at `https://api.buffer.com/graphql` with `BUFFER_ACCESS_TOKEN`. Mutations: `createPost`, `deletePost`. Queries: `post`, `posts`. The Buffer MCP at `https://mcp.buffer.com/mcp` is a dev-time tool only — Vercel runtime uses the GraphQL endpoint directly.

**Buffer free-tier guard**: `approveAndSchedule` checks `getQueuedPostsCount` and rejects if ≥9 (cap is 10) to prevent silent failures.

**Caption rules** (Claude system prompt, `src/lib/social/anthropic.ts`): hook ≤80 chars, 600-1200 char body, 3-6 lowercase camelCase hashtags, JSON-mode output `{caption, hashtags, imagePrompt, imageAltText}`, one retry on parse failure.

**Approval modes**: `addToQueue` (Buffer fills next available slot) or `customScheduled` (datetime picker, IST default). Channel posting schedule: 14 slots/week, Asia/Kolkata. Default cadence: 3 generations/week (Mon/Wed/Fri).

**Env vars required**: `SOCIAL_AGENT_ENABLED`, `ANTHROPIC_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `BUFFER_ACCESS_TOKEN`, `BUFFER_ORG_ID`, `BUFFER_LINKEDIN_CHANNEL_ID`. Optional: `BUFFER_GRAPHQL_URL` override.
