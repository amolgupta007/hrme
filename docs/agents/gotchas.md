# Gotcha index

Code comments and migrations cite these as "CLAUDE.md gotcha #N". The full text is in the linked file.
To add one: take the next number, put the text in the right area file, add a row here. Never renumber.

| # | Gotcha | File |
|---|---|---|
| 1 | pgvector | [database](database.md) |
| 2 | Next.js version | [platform](platform.md) |
| 3 | TypeScript build errors | [platform](platform.md) |
| 4 | Supabase CLI on Windows | [database](database.md) |
| 5 | RLS bypass | [database](database.md) |
| 6 | New tables not in migration | [database](database.md) |
| 7 | Supabase trigger function | [database](database.md) |
| 8 | Razorpay `stripe_*` columns | [billing-and-plans](billing-and-plans.md) |
| 9 | Razorpay checkout script | [billing-and-plans](billing-and-plans.md) |
| 10 | react-email packages | [platform](platform.md) |
| 11 | Sentry DSN | [platform](platform.md) |
| 12 | Supabase JSONB via SQL Editor | [database](database.md) |
| 13 | Training course categories | [hr-modules](hr-modules.md) |
| 14 | Training enrollment status | [hr-modules](hr-modules.md) |
| 15 | CTC rounding | [payroll](payroll.md) |
| 16 | Payroll LOP | [payroll](payroll.md) |
| 17 | `salary_structures` missing columns | [payroll](payroll.md) |
| 18 | `salary_structures` unique constraint | [payroll](payroll.md) |
| 19 | JambaHire enable flag | [hire](hire.md) |
| 20 | Offer token | [hire](hire.md) |
| 21 | Blog posts require redeploy | [platform](platform.md) |
| 22 | AI JD generation | [hire](hire.md) |
| 23 | Calendar ICS download | [hire](hire.md) |
| 24 | Interview feedback upsert | [hire](hire.md) |
| 25 | Onboarding nudge cron | [email-and-crons](email-and-crons.md) |
| 26 | Default leave policies on signup | [email-and-crons](email-and-crons.md) |
| 27 | LinkedIn share URL | [hire](hire.md) |
| 28 | `resend.ts` sender constants | [email-and-crons](email-and-crons.md) |
| 29 | Grievances enable flag | [hr-modules](hr-modules.md) |
| 30 | Grievances anonymous | [hr-modules](hr-modules.md) |
| 31 | Grievances RBAC | [hr-modules](hr-modules.md) |
| 32 | Blog table rendering | [platform](platform.md) |
| 33 | Employee page visibility | [auth](auth.md) |
| 34 | RBAC fallback | [auth](auth.md) |
| 35 | Profile field-level errors | [hr-modules](hr-modules.md) |
| 36 | Reviews `goals` JSONB shape | [hr-modules](hr-modules.md) |
| 37 | Reviews list view-mode comments | [hr-modules](hr-modules.md) |
| 38 | Reviews stale data on cycle switch | [hr-modules](hr-modules.md) |
| 39 | Onboarding card visibility | [hr-modules](hr-modules.md) |
| 40 | Attendance `auto_close` source value | [attendance](attendance.md) |
| 41 | Attendance `auto_closed` column | [attendance](attendance.md) |
| 42 | Attendance auto-clockout timestamp policy | [attendance](attendance.md) |
| 43 | Attendance settings JSONB path | [attendance](attendance.md) |
| 44 | Employee dashboard cards | [hr-modules](hr-modules.md) |
| 45 | `feedback-screenshots` bucket | [hr-modules](hr-modules.md) |
| 46 | Feedback dialog mounting | [hr-modules](hr-modules.md) |
| 47 | Feedback Cmd+/ inside form fields | [hr-modules](hr-modules.md) |
| 48 | JambaHire rejection emails NEVER include the internal reason | [hire](hire.md) |
| 49 | LOI flow stages the card visually in Screening | [hire](hire.md) |
| 50 | `offer → hired` is double-gated | [hire](hire.md) |
| 51 | `hired → anything` is hard-blocked | [hire](hire.md) |
| 52 | Audit log writes are best-effort, never block | [hire](hire.md) |
| 53 | JambaHire pipeline overhaul (M1–M5) requires 6 migrations to run in order | [hire](hire.md) |
| 54 | Payroll RLS is now enabled but service role bypasses it | [payroll](payroll.md) |
| 55 | Payroll `tax_regime` defaults to `'new'` | [payroll](payroll.md) |
| 56 | Payroll TDS is regime-aware AND FY-aware | [payroll](payroll.md) |
| 57 | `updatePayrollEntry` reads `annual_taxable_income` + `months_in_fy` from the entry | [payroll](payroll.md) |
| 58 | `additional_deductions_annual` is silently ignored in new regime | [payroll](payroll.md) |
| 59 | Bonus tax goes into the same `tds` field, not separately | [payroll](payroll.md) |
| 60 | AI Assistant feature gating | [assistant](assistant.md) |
| 61 | AI Assistant route registry must stay in sync | [assistant](assistant.md) |
| 62 | AI SDK v6 is `streamText` with a provider model object, not a plain string | [assistant](assistant.md) |
| 63 | AI SDK v6 `tool()` uses `inputSchema`, not `parameters` | [assistant](assistant.md) |
| 64 | Help articles align with ROUTE_REGISTRY by id↔route_key | [assistant](assistant.md) |
| 65 | `next build` cannot use `--rulesdir` | [platform](platform.md) |
| 66 | Anthropic rejects dots in tool names | [assistant](assistant.md) |
| 67 | Document Q&A indexes company-wide docs ONLY | [assistant](assistant.md) |
| 68 | Doc ingestion is non-blocking via `waitUntil` | [assistant](assistant.md) |
| 69 | `unpdf` + `mammoth` must be in `serverComponentsExternalPackages` | [platform](platform.md) |
| 70 | After editing help articles OR re-indexing docs, run the right script | [assistant](assistant.md) |
| 71 | Assistant budget is an IST-month rollup, enforced as HTTP 402 | [assistant](assistant.md) |
| 72 | Feedback is keyed by ORDINAL, not message id | [assistant](assistant.md) |
| 73 | Conversation history loads via re-mount | [assistant](assistant.md) |
| 74 | PII-redaction cron `/api/cron/assistant-redact` | [assistant](assistant.md) |
| 75 | JambaGeo Mapbox SSR | [geo](geo.md) |
| 76 | JambaGeo system visit rows are immutable | [geo](geo.md) |
| 77 | JambaGeo retention sweep is Phase-1 no-op | [geo](geo.md) |
| 78 | Pure helpers imported from "use client" files crash server components at runtime | [platform](platform.md) |
| 79 | Mapbox draw control / `addControl()` needs an `onLoad` gate | [geo](geo.md) |
| 80 | GitHub PR squash race | [platform](platform.md) |
| 81 | Lead address auto-geocoded on save | [geo](geo.md) |
| 82 | `GeoPageHeader` is the canonical h1+lede for every `/geo/*` page | [geo](geo.md) |
| 83 | Function props from Server Components to Client Components crash at REQUEST time, not build time | [platform](platform.md) |
| 84 | Late-policy WhatsApp is per-org BYO + email fallback | [late-policy](late-policy.md) |
| 85 | Late-policy secret/PII helpers must stay OUT of `"use server"` | [late-policy](late-policy.md) |
| 86 | Lateness skips overnight shifts in v1 | [late-policy](late-policy.md) |
| 87 | Bonus block reads `late_policy_flags`; override is a separate action | [late-policy](late-policy.md) |
| 88 | Late-policy counting is IST calendar-month | [late-policy](late-policy.md) |
| 89 | ADMS ATTLOG timestamps are device-local IST, not UTC | [biometric-devices](biometric-devices.md) |
| 90 | Device HTTPS must match the server | [biometric-devices](biometric-devices.md) |
| 91 | `attendance_records.source` CHECK only allows `web`/`device`/`auto_close` | [biometric-devices](biometric-devices.md) |
| 92 | `next build` exit 127 with no error = `.next` contention | [platform](platform.md) |
| 93 | Multi-loc attendance is org-by-serial by default | [biometric-devices](biometric-devices.md) |
| 94 | `getrequest` returns provisioning commands, not just `OK` | [biometric-devices](biometric-devices.md) |
| 95 | `employees.device_code` (PIN) is unique per org | [biometric-devices](biometric-devices.md) |
| 96 | Provisioning never pushes fingerprint templates | [biometric-devices](biometric-devices.md) |
| 97 | eSSL firmware speaks an `.aspx` ADMS dialect | [biometric-devices](biometric-devices.md) |
| 98 | eSSL batches devicecmd acks | [biometric-devices](biometric-devices.md) |
| 99 | eSSL devices prefer wired over WiFi and this eSSL model can't do TLS | [biometric-devices](biometric-devices.md) |
| 100 | Device PINs may be transmitted zero-padded | [biometric-devices](biometric-devices.md) |
| 101 | Leave-request scoping is enforced server-side in `requestLeave` | [leaves](leaves.md) |
| 102 | A membership lookup that FAILED must never read as "no membership" | [auth](auth.md) |
| 103 | A foreign key proves a row exists, not whose it is | [auth](auth.md) |
| 104 | One login can open several companies | [auth](auth.md) |
