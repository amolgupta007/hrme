# JambaHR: Copilot instructions

Read [`AGENTS.md`](../AGENTS.md) at the repo root first. It is the single source of project rules, and its index points to
the area file in `docs/agents/` for the code you are changing or reviewing.

When reviewing, look hardest for:

- A database query or write without an `org_id` check. The service-role client bypasses RLS.
- An export from a `"use server"` file without `getCurrentUser()` and a role check.
- An ignored Supabase `error`, or a failed read treated as "no data".
- Secrets, bank details, PAN, Aadhaar or salary data in logs, emails, tests or docs.
