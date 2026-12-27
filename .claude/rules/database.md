---
paths:
  - "supabase/**"
  - "packages/supabase/**"
  - "apps/web/scripts/*.sql"
---

# Database

Read `docs/agents/database.md` before editing this code.

- Additive and idempotent. Enable RLS on every new table.
- Apply before deploying the code that needs it, with the owner's approval.
- Never edit a migration that has already been applied.
