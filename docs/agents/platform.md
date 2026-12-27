# Build, framework and deploy gotchas

> Covers: Next.js, webpack, Sentry, blog and build traps. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Privacy and dependency checks (2026-12-27)

- **Sentry replay** masks text and inputs and blocks media (`sentry.client.config.ts`). Screens show salaries and ID numbers, so keep it that way. A test guards it.
- **`.github/workflows/security.yml`** scans new commits for secrets, fails a PR that adds a high or critical vulnerable package (compared with `main`), and lists existing ones in the run summary.
- **Dependabot** (`.github/dependabot.yml`) groups weekly minor and patch updates. Next.js majors and Expo/React Native minors are left out on purpose. Do not run a blanket `npm audit fix`: it mixes Expo 58 packages into the Expo 57 app.

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#2** **Next.js version**: Pinned to 14.2.x. Do not upgrade without migration plan.
- **#3** **TypeScript build errors**: `typescript: { ignoreBuildErrors: true }` in `next.config.js`. Supabase v2 type inference returns `never` for partial selects.
- **#10** **react-email packages**: Must be in `serverComponentsExternalPackages` in `next.config.js`. Removing crashes Vercel build.
- **#11** **Sentry DSN**: Must be `NEXT_PUBLIC_SENTRY_DSN` (not plain `SENTRY_DSN`) for client-side capture.
- **#21** **Blog posts require redeploy**: Read from `src/content/blog/` at build time via `fs`. New slugs 404 until redeployed.
- **#32** **Blog table rendering**: Tables wrapped in `.table-wrapper` via custom remark plugin. `border-radius` doesn't work with `border-collapse: collapse` — wrapper div carries the rounded border.
- **#65** **`next build` cannot use `--rulesdir`** for the custom `no-orphan-dashboard-route` ESLint rule. `next.config.js` sets `eslint: { ignoreDuringBuilds: true }` to decouple lint from build. Lint enforcement happens via `npm run lint` (which uses `next lint --rulesdir eslint-rules`). CI must run `npm run lint` separately if you want lint to gate deploys.
- **#69** **`unpdf` + `mammoth` must be in `serverComponentsExternalPackages`** (next.config.js) — pdf.js inside unpdf breaks if webpack tries to bundle it. Both are runtime `dependencies` (not devDeps), since extraction runs in the upload→ingest server path.
- **#78** **Pure helpers imported from "use client" files crash server components at runtime**: A Server Component importing a non-component utility (function/constant) from a file with `"use client"` directive works in dev but throws at request time in prod. Split pure logic to a non-`"use client"` `.ts` module. See `src/lib/geo/report-range.ts` (constants + `resolveRangeFrom`) as the canonical pattern; the client filter file and the server page both import from there.
- **#80** **GitHub PR squash race**: When a PR is open against branch tip A and more commits are pushed without refreshing the PR HEAD, the merge can resolve against the stale ref — commits silently never land on `main`. Verify after merge with `git merge-base --is-ancestor <commit> main`. PR #6 in this repo hit it once (2026-06-10); `4f9cb87` (the assistant linkage commit) had to be cherry-picked manually.
- **#83** **Function props from Server Components to Client Components crash at REQUEST time, not build time**: `next build` passes, then the page 500s ("Functions cannot be passed directly to Client Components"). Hit on 2026-06-12 when `/insights/leave` and `/insights/payroll` passed `formatValue={fn}` to recharts wrappers. Fix pattern: pass a serializable token (`format="inr" | "timeOfDay" | "percent" | "plain"`) and resolve the formatter inside the client component — see `makeFormatter()` in `src/components/insights/charts.tsx`. Audit any new server page that hands props to `"use client"` chart/dialog components.
- **#92** **`next build` exit 127 with no error = `.next` contention**, not your code. Multiple `next dev` servers on the same project share one `.next` dir and corrupt the production build. Stop ALL dev servers + `rm -rf .next`, then build. (Cost a long debugging detour on 2026-06-25.)
