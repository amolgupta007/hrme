---
paths:
  - "apps/web/src/app/iclock/**"
  - "apps/web/src/lib/attendance/{adms,iclock,device,resolve-zone}*"
  - "apps/web/src/actions/{attendance-devices,attendance-zones,fingerprint}.ts"
---

# Biometric devices

Read `docs/agents/biometric-devices.md` before editing this code.

- Device timestamps are IST, not UTC (#89).
- Dispatch is best effort: a failure must still answer `OK` so the device does not stall (#94).
