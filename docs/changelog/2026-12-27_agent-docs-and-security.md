# Changelog: agent docs and security hardening (27 Dec 2026)

PR #83. No migrations. Backlog items A01, A18, A21, A32, A33.

## Agent instructions
- `CLAUDE.md` (1,446 lines) split into a 100-line `AGENTS.md`, a short `CLAUDE.md` that imports it, and 20 files in `docs/agents/`. Text moved unchanged; a script compared every line.
- `.claude/rules/` points an agent to the right file when it opens matching code. `.claude/agents/` adds tenant, payroll and migration reviewers.
- `GEMINI.md`, `.github/copilot-instructions.md`, `apps/mobile/AGENTS.md`, `supabase/AGENTS.md` and a PR template added.
- `tests/repo/agent-context.test.ts` guards file size, links and gotcha numbers.

## Security
- Ids sent by the browser are checked against the caller's company before use (`checkOrgRefs`), across employees, hiring, documents, training, attendance, leads, screening, payroll and late policy.
- Internal helpers that were exported from action files moved to plain modules (`sync-beneficiary`, `objectives/queries`, `social/run-generation`).
- Sign-in identifiers are only added to a login no unrelated company uses. Only verified emails and phones match a person to a record.
- Cron routes and the Indeed webhook refuse all callers when their secret is not set.
- Sentry replay masks text, inputs and media.
- Secret scan, a new-vulnerability check and Dependabot added. Sentry, cross-spawn, shell-quote, papaparse, mammoth and `@vercel/functions` updated.

## Behaviour change
An employee whose login is also used by an unrelated company, or was found by matching, no longer gets the second sign-in method added automatically. They add it from **Set or change password** in the avatar menu.

## Open
- The restore drill has not been run: `docs/runbooks/restore-database-and-files.md`.
- `next` 14.2.x still has a critical advisory; the fix needs a major upgrade.
