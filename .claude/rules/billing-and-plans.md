---
paths:
  - "apps/web/src/actions/{billing,custom-plan}.ts"
  - "apps/web/src/config/plans.ts"
  - "packages/shared/src/plans.ts"
  - "apps/web/src/lib/razorpay.ts"
  - "apps/web/src/app/api/webhooks/razorpay/**"
---

# Plans and billing

Read `docs/agents/billing-and-plans.md` before editing this code.

- Change a plan only from a signature-verified webhook, never from the browser callback.
