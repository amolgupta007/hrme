# Mobile app and BFF

> Covers: Expo app, `/api/mobile/*`, push, releases, Phase D decisions. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

### Mobile BFF (`/api/mobile/*`) — Phase C, shipped 2026-07-06
- Mobile (`apps/mobile`) authenticates with `@clerk/clerk-expo` (same Clerk instance) and calls
  `/api/mobile/*` route handlers with `Authorization: Bearer <session token>`; clerkMiddleware
  verifies it. Routes are in the middleware public matcher (they 401 JSON themselves — no
  sign-in redirect for API clients).
- Active org: `X-Org-Id` header instead of the `jambahr_active_org` cookie. `getCurrentUser`
  accepts `{ orgIdHint }` — validated against real memberships by `resolveActiveOrg`, same
  tamper-safety as the cookie. No hint/invalid hint → first membership.
- Contract types live in `@jambahr/shared/auth/types` (`MobileMeResponse` etc.) — the thin
  auth interface from PRD-01; web route and mobile client both import them.
- Rule: mobile NEVER gets a Supabase client. All mobile data = new `/api/mobile/*` endpoints
  reusing the existing server-action guards.
- **Mobile app structure** (`apps/mobile/src/`, Expo Router root is `src/app/`, NOT `app/`):
  `src/app/_layout.tsx` (Sentry + ClerkProvider + SessionProvider), `src/app/index.tsx` (auth gate +
  role router), `src/app/(auth)/sign-in.tsx`, `src/app/(staff)/…` (Home/Attendance/Leave/Payslips/Profile),
  `src/app/(admin)/…` (Home/Approvals/People/Reports/Profile), `src/lib/api.ts` (BFF fetch,
  Bearer + X-Org-Id), `src/lib/session.tsx` (`/api/mobile/me` context), `src/lib/sentry.ts`
  (Sentry init, DSN-gated). Design tokens come from `@jambahr/config/tokens` (single source,
  drift-tested against the web theme in `apps/web/tests/design-tokens/`). Full dev-loop /
  env-var docs: `apps/mobile/README.md`.
- **Mobile gotchas** (cost real debugging time in Tasks 3–7 — do not "fix" these without reading
  the history first):
  - **Expo Go on iOS is frozen at SDK 54** (App Store review stall since ~May 2026; see
    expo.dev/changelog/expo-go-and-app-store-may-2026). The working device loop today is
    **Android**: sideload the Expo Go 57 APK from expo.dev/go. iPhone testing waits on the
    Apple Developer org enrollment (D-U-N-S initiated 2026-07-05, pending) → then EAS
    development builds / `eas go` via TestFlight.
  - Root `npm run dev` starts **only** the web app (`turbo dev --filter=web`). Metro is
    separate: `npm run dev:mobile` from root, or `npx expo start` from `apps/mobile`. Running
    two Metros against one project causes a port clash + Expo Go confusion.
  - `npx expo start --clear` is required after any babel/metro/tailwind config change — Metro's
    transform cache serves stale resolutions otherwise.
  - `apps/mobile/metro.config.js` has a **load-bearing** `resolveRequest` pinning
    `react-native-css-interop` to a single instance (npm can't hoist it past the web app's
    React 18; two copies silently no-op NativeWind styles on device). **Do not modify this
    file** without understanding why it's there. It also carries a `resolver.blockList` (added
    2026-08-12, commit `dfbf180`) that excludes `apps/web/**` + web-only root packages
    (`@dnd-kit`, `recharts`, `next`, `@react-pdf`, mapbox) from Metro's crawl/watch — Windows has
    no Watchman, so Metro's Node `fs.watch` fallback crashes (`UNKNOWN`, errno `-4094`) trying to
    watch those deep web-only trees. Add new web-only deps to that array if the crash recurs.
  - `apps/mobile/eslint.config.js` is a **manual port** of `eslint-config-expo/flat/default.js`
    (the stock config's `require('eslint/config')` resolves the monorepo root's ESLint 8 and
    crashes). Re-sync it by hand if upstream `eslint-config-expo` changes.
  - The Clerk **dev** instance had `force_organization_selection: true`, which held mobile
    sessions in `pending` (`isSignedIn` stays false — sign-in appears to silently bounce back).
    PATCHed off on the dev instance 2026-07-06. **Check the production Clerk instance for the
    same setting before pointing the mobile app at prod** — custom native auth flows don't
    auto-handle Clerk session tasks the way the web `<SignIn>` components do.
  - Phone-OTP sign-in does not deliver SMS on the dev Clerk instance (MSG91 webhook is wired to
    the production instance only). Use email-code as the dev sign-in factor.
  - **iOS bundle id is permanent once the first `eas build --platform ios` registers the App ID
    with Apple.** Shipped id = `com.jambahr.mobile` (app.json, both platforms, set Phase C) — PRD 05
    says `com.jambahr.app` but the shipped id wins; change it BEFORE the first iOS build or never.
    Also: `eas device:create` must run before the iOS build (ad-hoc provisioning), and the first
    `eas build` writes `extra.eas.projectId` into app.json — commit that change.
  - Windows Firewall must allow Node.js on private networks or a phone can't reach Metro (8081)
    or the BFF (3000). `npx expo start --tunnel` is the fallback.
  - **Native modules are feature-detected, never platform-detected.** `storage.ts` (MMKV),
    `location.ts` (expo-location) and `haptics.ts` (expo-haptics) all `require()` inside a
    try/catch and degrade, because a dev build made before the install simply lacks the module
    and a static import would crash the bundle at eval time. Never replace these with
    `Platform.OS` checks — Expo Go runs on real devices, so the OS tells you nothing.
    `expo-location` + `expo-haptics` (added D5, 2026-08-12) need **one EAS rebuild** before they
    work on a phone; until then they self-report unavailable and punches record untagged.
  - **Strings**: new user-facing copy goes in `src/locales/en.ts` and is read via
    `strings` / `useStrings()` from `@/lib/i18n` (typed nested object, not a `t("a.b.c")` API,
    so a bad key is a compile error). Older screens still hold copy inline and are migrated as
    they're touched — put NEW copy in the locale file.
  - **Dark mode is NOT active.** `mobilePaletteDark` exists in `@jambahr/config/tokens` and
    `app.json` still pins `userInterfaceStyle: "light"`. Turning it on is a mechanical sweep
    (`dark:` variants + replacing literal hex `color=` props with token lookups) that needs a
    device to verify. Flipping the switch without the sweep ships a half-dark app.
  - **Version gate**: `GET /api/mobile/config` (unauthenticated by design — a client too old to
    authenticate is exactly the one that must be told to upgrade) drives a hard block screen via
    `MOBILE_MIN_VERSION`. It **fails open** everywhere; leave `MOBILE_MIN_VERSION` unset unless
    you genuinely need to block a build, because setting it wrongly locks people out of
    clocking in.
  - **Android push needs a notification channel or it is silently degraded.** Channel ids +
    importances live in `@jambahr/shared/mobile/push-channels` because BOTH sides name them:
    the client creates them (`push.ts`, at module load — a notification can arrive before any
    screen mounts) and the server sends a matching `channelId` + FCM `priority`. A drift
    delivers on Android's default-importance fallback — no banner, no sound, nothing in the
    logs. Channel settings are **immutable on-device once created**, so changing an importance
    means shipping a new id (hence the `_v1` suffixes), never editing the existing one.
  - **Android FCM is wired conditionally** via `apps/mobile/app.config.js`:
    `android.googleServicesFile` is only set when `google-services.json` exists (locally, or
    materialised by the EAS `GOOGLE_SERVICES_JSON` file secret). Declaring it statically in
    `app.json` would break `expo start`, `prebuild` and the CI config-introspection job for
    anyone without the credential. Missing file ⇒ Android build succeeds with no remote push.
  - **Location is declared PRECISE on both stores**, not coarse. A 200m office geofence can't
    be resolved from Android's `ACCESS_COARSE_LOCATION` (~1–3 km), and Apple counts ≥3 decimal
    places as precise. Only a coarse derivative (office name / locality) is *retained* — say
    that in listings, but never downgrade the declaration. Android 12+ users who pick
    "Approximate only" resolve to **remote**, never a false "at office" (fail-safe).
  - `android.edgeToEdgeEnabled` is **not configurable** in SDK 57 (Android 16 makes it
    mandatory; Expo warns if you set it). Content draws under the system bars, so the root
    layout pins `<StatusBar style="dark" />` — without it the icons vanish on light surfaces.
  - **Release runbook**: `docs/mobile-release/` — `00-release-runbook.md` (the sequence),
    `01-app-review-notes.md` (paste into App Store Connect; read its sign-in warning — a fixed
    Clerk test code does NOT work against production), `02-privacy-labels.md` (both stores'
    privacy forms + the required-reason API table), `03-dpdp-and-privacy-copy.md` (policy text
    and the claims it commits the product to), `04-play-console.md` (the whole Android path —
    FCM, tracks, Data Safety, and the device checks CI can't do),
    `06-ci-release-and-device-test.md` (`.github/workflows/mobile-release.yml`: tag `mobile-v<expo.version>`
    → gated EAS production build + auto-submit to Play internal / TestFlight; manual dispatch for
    preview builds + optional Maestro emulator smoke; needs the `EXPO_TOKEN` repo secret).

### Mobile Phase D — Slice 2 (Leave + Payslips + Profile + 5-tab IA) — feat/mobile-d2 (2026-08-11, awaiting device pass)
- Plan: `docs/superpowers/plans/2026-08-10-mobile-phase-d-slice2.md`. Design (hi-fi 2a/2b/2c): `docs/design/mobile/mobile-design-spec.md`.
- **5-tab IA**: the `(staff)`/`(admin)` route groups converged into ONE `(tabs)` group — Home · Leaves · People · Grow · More. Attendance/Payslips/Profile are **stacked routes** (not tabs); Attendance opens from the Home TodayCard. `index.tsx` routes every role to `/(tabs)/home`.
- **Half-day leave** (mobile-first; **web UI shipped 2026-09-03**, PR #40 `e5fa4e2` — see "Half-day leave on web" below): migration `103` adds `leave_requests.start_half_day`/`end_half_day` (booleans). Shared pure `computeLeaveDays(start,end,startHalf,endHalf)` (`@jambahr/shared/leaves`) is the SINGLE source used by the web action (persist), the BFF (validate), the mobile sheet (preview), and the optimistic insert. Web `requestLeave` re-derives days when a half-day flag is set; the web dialog now sends flags of its own.
- **New BFF** (`/api/mobile/leave`{,/apply,/cancel,/approvals,/decide}, `/api/mobile/payslips`{,/[entryId]}, `/api/mobile/profile`{,/avatar}, `/api/mobile/directory`): all built DIRECT (not composing cookie-bound web actions) so they're header-org-correct. **Multi-org rule (load from Task-3 bug):** any mobile MUTATION that composes a web action must thread `orgIdHint` through it — the leave actions gained an optional trailing `orgIdHint?` param; passing `undefined` (web) falls through to cookie unchanged. Composing a cookie-bound action from mobile silently writes the FIRST-membership org for multi-org users (fail-safe but a silent no-op on `decide`).
- **Payslips**: native render (no PDF). Detail is IDOR-guarded (entry must match caller's org+employee → 404). List excludes draft runs. **Profile**: view-broad, edit-narrow (only phone/personal_email/emergency-contact/whatsapp_opt_in writable; POST schema is `.strict()` so PAN/Aadhaar/names/dob are rejected, not stripped); PAN/Aadhaar rendered masked (last-4); salary NEVER in the profile/directory payload. Avatar EDIT deferred (no `expo-image-picker` dep) — read-only for now; the BFF avatar route exists.
- **Approvals** (Leaves tab manager segment) is gated at three layers — segment control render, `useMobileQuery enabled: isManager`, and server (empty for non-managers; `decide` has a manager-scope guard closing a latent web gap where any manager+ could approve any org request).
- Gotcha: leave balances aggregate by CALENDAR year (mirrors web `listLeavePolicies`) but the Leaves header shows an "FY" label — cosmetic mismatch, revisit if FY accrual ships.

### Mobile Phase D (Staff MVP) — PLANNED, awaiting go-ahead (2026-07-06)
- **Decision record: `docs/prds/mobile/02A-PHASE-D-DECISIONS.md`** (read before implementing
  any Phase D work) · Slice-1 task plan: `docs/superpowers/plans/2026-07-06-mobile-phase-d-slice1-attendance-home.md`
  · Specs: `docs/prds/mobile/02-PRD-Staff-MVP.md` + `PRD-addendum-mobile-data-layer.md` (binding).
- Slices: **D1** attendance + home (punch, offline queue, month calendar, EAS Android dev
  build) → **D2** leave (incl. half-day — mobile-first; web UI followed 2026-09-03) + payslips (native
  render, no PDF) + profile → **D3** push (new PRD), FlashList sweep, payslip PDF.
- Locked decisions (detail in 02A): mobile punches go through **`attendance_punch_events`
  (`source:'mobile'`) + `recomputeAttendanceDay`**, never web's direct `attendance_records`
  write; idempotency via new `client_event_id` column; mobile GPS punches **bypass zone
  filtering**; month calendar = new pure `computeMonthCalendar` in `packages/shared`; leave
  balances are **derived by aggregation** (`leave_balances` table is written by nothing — the
  dashboard widget reading it is a known bug); regularization v1 = **pending punch events**
  approved via the existing web punch-review flow (no new table); all mobile data via composed
  `/api/mobile/*` BFF endpoints (one per screen), DTOs in `packages/shared/src/mobile/`;
  TanStack Query + MMKV per the addendum (**MMKV/FlashList need a dev build, not Expo Go**).
- Known web gaps found during Phase D investigation (fix candidates): `cancelLeave` lacks an
  ownership check; `requestLeave` lacks server-side overlap/balance validation; web `clockIn`
  direct-write contends with the ADMS rollup upsert (last writer wins).
