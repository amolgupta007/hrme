---
paths:
  - "apps/web/src/middleware.ts"
  - "apps/web/src/lib/{current-user,managers}.ts"
  - "apps/web/src/lib/{auth,clerk,ownership,invites}/**"
  - "apps/web/src/actions/{active-org,organizations,ownership,employees,invites}.ts"
  - "apps/web/src/app/(auth)/**"
  - "apps/web/src/types/index.ts"
---

# Auth and tenancy

Read `docs/agents/auth.md` before editing this code.

- A failed membership lookup must throw, never read as "no workspace" (#102).
- The active-org cookie is only a hint; always re-check real membership.
- `updateEmployee` must not demote an owner.
