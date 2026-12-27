---
paths:
  - "apps/web/src/actions/{leaves,holidays}.ts"
  - "apps/web/src/lib/{leaves,holidays}/**"
  - "apps/web/src/components/leaves/**"
  - "apps/web/src/app/dashboard/leaves/**"
  - "packages/shared/src/{leaves,holidays}/**"
---

# Leaves and holidays

Read `docs/agents/leaves.md` before editing this code.

- `computeLeaveDays` is the only place leave days are counted.
- A failed week-off or holiday read is an error, never "allowed".
