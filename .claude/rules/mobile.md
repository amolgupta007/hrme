---
paths:
  - "apps/mobile/**"
  - "apps/web/src/app/api/mobile/**"
  - "apps/web/src/lib/mobile/**"
  - "packages/shared/src/mobile/**"
  - ".github/workflows/mobile-release.yml"
---

# Mobile

Read `docs/agents/mobile.md` before editing this code.

- No Supabase client in the app. All data goes through `/api/mobile/*`.
- A mobile mutation that reuses a web action must pass `orgIdHint`.
- Do not edit `apps/mobile/metro.config.js` before reading why it is that way.
- Detect native modules by feature, never by platform.
