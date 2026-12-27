@AGENTS.md

# Claude Code notes

- `.claude/rules/` loads a pointer to the right `docs/agents/` file when you open matching code. Follow it before editing.
- Reviewers in `.claude/agents/`: `tenant-isolation-reviewer` for any action, route or query change; `payroll-reviewer` for
  payroll maths; `migration-reviewer` for anything in `supabase/migrations/`.
- Put new project knowledge in `docs/agents/`, not here. This file only holds Claude-specific notes.
- "CLAUDE.md gotcha #N" in code comments refers to `docs/agents/gotchas.md`.
