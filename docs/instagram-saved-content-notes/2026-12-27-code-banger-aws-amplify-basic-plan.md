# AWS Amplify Basic plan: $0 hosting + Postgres + auth + API, and its limits

- Creator: @code.banger (Hindi explainer)
- Original: https://www.instagram.com/reel/DhacktKutO9/ (posted 2026-12-26)
- Collection: AI Coding & Claude Tools (already filed there when found)
- Processed: 2026-12-27
- Verification: verified, with limits the reel does not mention (below)

## What the reel claims

The relaunched AWS Amplify bundles what people usually split across a host
(like Vercel) and a backend service (like Supabase) into one AWS account:
connect a GitHub repo, it detects the framework (Next.js in the demo), builds,
deploys globally, and provides a PostgreSQL database, user sign-in/auth, and a
data API, with one-step rollback to the previous version. The headline is the
Basic plan at $0/month including up to 25 apps, 100 GB data transfer,
1 million requests, and 2 backends; if a limit is exhausted the site pauses
until the next cycle instead of generating an Amplify bill, while other AWS
services (the reel names S3) still cost extra.

## Verification (checked 2026-12-27 against AWS docs)

All headline numbers match AWS's own pricing/limits page:
https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html

- Basic is USD $0/month; Pro $20, Pro Plus $45. One plan covers the apps in
  one AWS account and can be shared with a team at no per-seat cost.
- Basic allowances: up to 25 apps (2 environments each), up to 2 backends
  (10 concurrent backend branches), 100 GB data transfer, 1 million CDN
  requests, 5 vCPU-hours and 400 GB-hours of compute including builds,
  100 BCU-hours of backend compute per backend, and database storage up to
  2 GB-months per account (1 GB-month per branch).
- Backend = PostgreSQL + authentication + data API, metered in Backend
  Compute Units (1 BCU is roughly 2 GiB memory with matching CPU/network).
- Overage is not available on Basic, so Amplify itself does not bill past the
  allowances: passing 1M CDN requests or 100 GB stops serving until the
  allowance resets (billing cycle is the calendar month) or you upgrade;
  exhausting compute pauses server compute/builds; exhausting backend compute
  pauses the backend until manually resumed after reset/upgrade.
- Rollback and preview-before-deploy are part of the product description in
  the same docs.

## Limits and costs the reel does not mention

- "₹0 bill" applies to Amplify only. Connected AWS resources (e.g. S3,
  Bedrock), Route 53 hosted zones, and CloudWatch Logs above its free tier
  are billed separately. Set an AWS Budgets alert before experimenting.
- On Basic, backends pause after 7 days of inactivity, and there is no
  point-in-time recovery, VPC connectivity, or customer web ACL — fine for
  prototypes, a real constraint for production.
- Database storage is small (1 GB per branch); a growing app will hit storage
  or the 5 vCPU-hour build/compute allowance before the 100 GB transfer cap.
- AWS caps Basic plans at 10 per AWS organisation and can restrict abusive
  use; new accounts may start with lower limits.
- One page view usually consumes several CDN requests, so 1M requests is
  well under 1M page views.

## Worth acting on

A credible $0 home for a prototype or side project that needs hosting plus
Postgres/auth/API in one place, with no surprise Amplify bill. Before moving
anything real: confirm the app fits the compute/storage allowances, decide
how you would export the Postgres data and leave, and keep billing alerts on
for the non-Amplify AWS services around it. Re-check the pricing page above
before relying on these numbers, as plan terms can change.
