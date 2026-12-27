# Mobile app

Root rules: [`AGENTS.md`](../../AGENTS.md). Read [`docs/agents/mobile.md`](../../docs/agents/mobile.md) before editing.

- No Supabase client here. All data goes through `/api/mobile/*` in `apps/web`.
- Do not edit `metro.config.js` before reading why it is that way.
- Detect native modules by feature, never by platform.
- New user-facing text goes in `src/locales/en.ts`.
- Check: `npx turbo typecheck lint --filter=mobile` from the repo root.
