# Store listing — copy, URLs, icons and screenshots

Everything to type into App Store Connect and the Play Console for the store
listing. Character counts are checked against each store's limit.

Companion docs: `01-app-review-notes.md` (review notes and sign-in),
`02-privacy-labels.md` (privacy forms), `04-play-console.md` (Android path).

---

## 1. URLs

| Field | Value | Notes |
|---|---|---|
| Support URL (both stores) | `https://jambahr.com/support` | Public page, `apps/web/src/app/support/page.tsx`. Apple needs a web page with contact details; a `mailto:` doesn't count. |
| Marketing URL (Apple, optional) | `https://jambahr.com` | |
| Privacy policy URL (both) | `https://jambahr.com/privacy` | Must include the mobile section from `03-dpdp-and-privacy-copy.md` **before** you submit. |
| Account deletion URL (Play) | `https://jambahr.com/account-deletion` | Already live. |
| Contact email (Play, shown publicly) | `support@jambahr.com` | |

## 2. Text

### Apple (App Store Connect)

| Field | Limit | Text | Length |
|---|---|---|---|
| Name | 30 | `JambaHR` | 7 |
| Subtitle | 30 | `HR, attendance & payslips` | 25 |
| Keywords | 100 | `attendance,clock in,leave,payslip,payroll,employee,staff,timesheet,punch,wfh,approvals,india` | 92 |
| Promotional text | 170 | Clock in with one tap, apply for leave in seconds, and see your payslip the day it lands. Managers approve requests on the go. | 126 |
| Description | 4000 | See §2.3 | |

Keyword rules: comma-separated, no spaces after commas, and don't repeat words
already in the name or subtitle (Apple indexes those anyway). Promotional text
can be changed at any time without a new review; everything else needs one.

### Google Play

| Field | Limit | Text | Length |
|---|---|---|---|
| App name | 30 | `JambaHR` | 7 |
| Short description | 80 | Clock in, apply for leave, view payslips and approve requests on the go. | 72 |
| Full description | 4000 | See §2.3 | |

### 2.3 Full description (both stores)

```
JambaHR puts your workplace in your pocket. It's the mobile companion to JambaHR, the HR platform used by growing companies across India.

FOR EMPLOYEES
• Clock in and out with one tap, even offline; punches sync when you're back online
• See your attendance for the whole month, including late marks and holidays
• Apply for leave, including half-days, and track approval
• View your payslips and download them as PDF
• Get notified when your leave is approved or your payslip is ready

FOR MANAGERS AND ADMINS
• Approve leave and attendance requests from one inbox
• See who's in today and look up your team
• Quick reports on attendance and leave

LOCATION-VERIFIED CLOCK-IN
If your company turns it on, the app checks your location once, only at the moment you clock in, to confirm whether you're at the office. It never tracks you in the background.

PLEASE NOTE
JambaHR is for employees of companies that use JambaHR. Your employer needs to invite you before you can sign in.
```

Plain capitals for headings because neither store renders markdown. The last
paragraph matters for review: it explains up front why there is no public
sign-up. Never add pricing, plans or "upgrade" wording — the app has no
purchase UI, and mentioning paid features invites a guideline 3.1 question.

## 3. Category and rating

- **Apple:** Primary *Business*, secondary *Productivity*. Age rating 4+ (all "None").
- **Play:** Category *Business*. Content rating questionnaire → Everyone.

## 4. Icons

The app icons are the JambaHR bear on charcoal, generated from
`apps/web/public/Jamba.png` (2026-12-08). They replaced the Expo template icons,
which had been shipping until then.

| File | Size | Used for |
|---|---|---|
| `apps/mobile/assets/images/icon.png` | 1024×1024, no alpha | iOS app icon (Apple rejects transparency) |
| `apps/mobile/assets/images/android-icon-foreground.png` | 1024×1024 | Android adaptive icon; bear inside the 66/108 safe circle |
| `apps/mobile/assets/images/android-icon-background.png` | 1024×1024 | Android adaptive icon background (charcoal) |
| `apps/mobile/assets/images/android-icon-monochrome.png` | 1024×1024 | Android 13+ themed icons (white silhouette) |
| `apps/mobile/assets/images/splash-icon.png` | 456 wide, transparent | Launch screen, on the brand-teal background |
| `docs/mobile-release/store-assets/app-store-icon-1024.png` | 1024×1024 | App Store Connect if it asks for one separately |
| `docs/mobile-release/store-assets/play-store-icon-512.png` | 512×512 | Play Console → Store listing → App icon |

Icons are native: they only change with a new store build, never through an OTA
update.

## 5. Screenshots

The app is iPhone-only (`supportsTablet: false`), so no iPad set is needed.

| Store | Required |
|---|---|
| Apple | 3–10 at **1290×2796** (6.7"). Apple scales them for smaller iPhones. |
| Play | 2–8 phone screenshots, portrait, at least 1080×1920 |
| Play | **Feature graphic**, 1024×500 (no device frame; shown at the top of the listing) |

**How to capture:** install a build, sign in to the seeded demo tenant (never a
real customer — it keeps real names out of the store), and take plain
screenshots on any iPhone and Android phone. They are then framed onto a brand
background with a caption above the phone and exported at the exact sizes.

**Suggested set, in order:**

| # | Screen | Caption |
|---|---|---|
| 1 | Home, Today card | Clock in with one tap |
| 2 | Clock in with location | Verified at the office, or tagged remote |
| 3 | Leave balance + apply sheet | Apply for leave in seconds, half-days too |
| 4 | Payslip detail | Your payslip, the day it's paid |
| 5 | Approvals inbox (admin) | Approve requests on the go |
| 6 | Attendance month calendar | Your whole month at a glance |

Before taking them: put the phone's clock on a round time, full battery and
signal (iOS simulator: `xcrun simctl status_bar booted override --time 9:41`),
and make sure the demo data shows the screens filled in rather than empty.
