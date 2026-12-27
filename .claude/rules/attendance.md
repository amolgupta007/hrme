---
paths:
  - "apps/web/src/actions/{attendance,shifts,overtime,week-off,wfh,location-punch}*"
  - "apps/web/src/lib/attendance/**"
  - "apps/web/src/lib/reports/**"
  - "apps/web/src/components/attendance/**"
  - "apps/web/src/app/dashboard/attendance/**"
  - "packages/shared/src/attendance/**"
  - "apps/web/tests/attendance/**"
---

# Attendance

Read `docs/agents/attendance.md` before editing this code.

- Deploy attendance changes after hours: people are clocking in all day.
- A punch must never be lost to a failing side effect (location, lateness, email).
- Also read `docs/agents/late-policy.md` for lateness and `docs/agents/biometric-devices.md` for device punches.
