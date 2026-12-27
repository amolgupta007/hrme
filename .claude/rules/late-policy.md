---
paths:
  - "apps/web/src/actions/{late-policy,whatsapp-credentials}.ts"
  - "apps/web/src/lib/attendance/late*"
  - "apps/web/src/lib/whatsapp/**"
  - "packages/shared/src/attendance/late*"
---

# Late-arrival policy

Read `docs/agents/late-policy.md` before editing this code.

- `loadCountableLates` is the only definition of a late that counts.
- Never evaluate days before `evaluate_from`.
