---
paths:
  - "apps/web/src/components/emails/**"
  - "apps/web/src/lib/{resend.ts,email/**}"
  - "apps/web/src/app/api/cron/**"
  - "apps/web/vercel.json"
---

# Email and crons

Read `docs/agents/email-and-crons.md` before editing this code.

- Every cron route checks `Bearer ${CRON_SECRET}`.
- Claim the row before sending, so a rerun cannot send twice.
