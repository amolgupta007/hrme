# Database

Root rules: [`AGENTS.md`](../AGENTS.md). Read [`docs/agents/database.md`](../docs/agents/database.md) before editing.

- Migrations are applied by hand to one live database. Never apply one without the owner's approval.
- Additive, safe to run twice, next free number. Never edit one that has been applied.
- New tables: `org_id`, RLS enabled, indexes, and types updated in `packages/supabase`.
- Apply the migration before deploying the code that needs it.
