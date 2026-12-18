# CI release pipeline + live device test

How signed builds get made, how they reach a real Android phone and a real
iPhone, and what to check on each before a store submission.

Workflow: `.github/workflows/mobile-release.yml`. It runs the same gate as CI
(lint, tests, mobile/shared typecheck, Expo config introspection), then starts
the EAS build.

---

## 1. One-time setup [you]

| # | Step | Why |
|---|---|---|
| 1 | expo.dev → Account settings → **Access tokens** → create a robot token. GitHub → repo **Settings → Secrets and variables → Actions** → add `EXPO_TOKEN`. | The workflow can't start a build without it. It fails at the first step with a clear message if it's missing. |
| 2 | Check `eas env:list --environment preview` and `--environment production` both list `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_SENTRY_DSN` (runbook §2). | Without them a standalone build crashes on launch (white screen). |
| 3 | Android signing: nothing to do if the earlier `eas build -p android` let EAS create the keystore. Check with `eas credentials -p android`. **Back up the keystore** from that menu (Download credentials) and store it offline. | Losing the upload key means a Play support ticket to reset it. |
| 4 | iOS signing: EAS-managed. The first production iOS build creates the distribution certificate and App Store profile. `eas credentials -p ios` shows them. | — |
| 5 | Android submit: upload the **first** AAB to Play Console by hand (internal testing track). Then Play Console → Setup → API access → create a Google Cloud service account with the *Release manager* role, download its JSON key, and upload it with `eas credentials -p android` → *Google Service Account*. | Google rejects API uploads for an app that has never had a build. After that, `--auto-submit` works. |
| 6 | iOS submit: create the App Store Connect record (`05-founder-setup-guide.md` §2), then run `eas submit -p ios --profile production --latest` once from your machine **or** add an App Store Connect API key with `eas credentials -p ios`. | Non-interactive submit needs EAS to already know the app (ascAppId) and to have an API key. |
| 7 | iPhone for **preview** (ad-hoc) builds only: `eas device:create`, open the link on the iPhone, install the profile. Register before building; devices added later need a rebuild. | Ad-hoc builds only install on registered devices. TestFlight needs no registration. |

## 2. Running it

**Test build for phones** (no store): Actions → *Mobile release* → Run workflow →
`profile: preview`, `platform: all`, optionally `smoke: true`.

- Android: an APK. The job summary has the build page link; open it on the phone
  and install (allow "install unknown apps" for the browser).
- iPhone: an ad-hoc IPA, installable only on devices from §1 step 7.
- `smoke: true` waits for the Android build, boots an emulator, installs the APK
  and runs `.maestro/smoke-sign-in.yaml` (the white-screen check). Screenshots
  are uploaded as the `maestro-smoke` artifact.

**Store release**:

1. Bump `expo.version` in `apps/mobile/app.json` and add a `CHANGELOG.md` entry.
2. Merge to `main`.
3. `git tag mobile-v<version> && git push origin mobile-v<version>`.

The tag must match `expo.version` or the gate fails. A tag builds production for
both platforms and auto-submits: Android to the Play **internal** track, iOS to
**TestFlight**. Build numbers auto-increment on EAS (`appVersionSource: remote`).

You can also do a production build without submitting: Run workflow →
`profile: production`, `submit: false`.

**Recommended route for the iPhone test:** a production build submitted to
TestFlight. No UDID registration, and it's the exact binary reviewers get.
Use preview/ad-hoc only if you need a build before the App Store Connect record
exists.

## 3. Device test pass

Do it on the build you're about to promote, on **one Android phone and one
iPhone**, at least one of them a **clean install** (never had a JambaHR dev
build; see runbook §5 on `BadEnvironmentKeyInToken`). Sign in with the demo
tenant from `05-founder-setup-guide.md` §3.

Copy the table into the PR or release notes and fill it in.

| # | Check | Android | iPhone |
|---|---|---|---|
| 1 | Cold start reaches the sign-in screen (no white screen), under ~2 s | | |
| 2 | Sign in with email code (employee) | | |
| 3 | Home shows today's card, announcements | | |
| 4 | Clock in: location consent sheet → OS prompt → punch recorded; label shows office/remote | | |
| 5 | Choose "Approximate"/deny location → punch still records (or is blocked only in `required` mode) | | |
| 6 | Airplane mode → clock out → back online → punch syncs once, no duplicate | | |
| 7 | Leaves: balances load; apply full-day and half-day; cancel a pending one | | |
| 8 | Payslips: list excludes drafts; open one; PDF opens | | |
| 9 | Profile: edit phone/emergency contact; PAN/Aadhaar masked | | |
| 10 | Sign out → sign in as admin → Approvals: approve one leave | | |
| 11 | Push: approval notification arrives as a heads-up banner with sound (Android channel `approvals_v1`) | | |
| 12 | Background → foreground after 5 min: session still valid, data refreshes | | |
| 13 | Profile → Delete my account is reachable (do not submit on the demo user) | | |
| 14 | No pricing / upgrade / purchase UI anywhere | | |
| 15 | Rotate / large font (Accessibility → font size max): nothing clipped beyond use | | |

Then check Sentry for the build's release: no new crash issues, and
`cold_start_js_ms` within budget.

## 4. What the pipeline does not do

- It can't touch a physical phone. Section 3 is manual by design.
- The Play production rollout and the App Store "Submit for review" stay manual,
  in the consoles. The pipeline stops at internal track / TestFlight.
- No OTA: JS-only fixes still go out by hand with
  `eas update --branch production --message "..."` (runbook §6).
