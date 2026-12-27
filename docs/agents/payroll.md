# Payroll

> Covers: payroll admin, engine, payslips, tax, RazorpayX payouts. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Payroll Admin (shipped 2026-12-08, branch `claude/blissful-bohr-s7zrqc`)

An accountant/payroll person gets full payroll access without being an admin. Spec: `docs/prds/payroll-admin-role.md`. Plan: `docs/superpowers/plans/2026-12-07-payroll-admin-phase1.md`.

- **Guard:** one module, `src/lib/auth/require-payroll.ts` (`requirePayrollManager`). Payroll action files + payroll API routes must not call `isAdmin(`; `tests/payroll/payroll-admin-integrity.test.ts` enforces it. `canViewPayslip`'s viewer field is `canViewAll`.
- **Grant UI:** Payroll → Settings → "Payroll Admins" card (owner/admin only), plus a "Payroll access" select in the employee edit dialog.
- **Self-pay guard:** a Payroll Admin can't change their own structure, revision, entry or line items, or waive their own late flag (`overrideLateFlag`) ("You can't change your own pay. Ask an owner or admin.").
- **Audit:** `payroll_audit_log` entity `payroll_access`, action `update`, field `payroll_access`, reason `granted|revoked`. Migration 128 widened the entity CHECK (the original names violated the CHECKs). A failed audit write rolls the grant back; grant updates are conditional on the previous value.
- **Phase 1 limits:** no RazorpayX / Pay Now / disbursement, OT push or contractor pay for Payroll Admins (still owner/admin); they mark runs paid manually, except in orgs with RazorpayX connected, where `markPayrollPaid` refuses them (secret-free check `src/lib/payroll/razorpayx-status.ts`) and only an owner/admin sends payouts. No payroll emails or dashboard card.
- **Migrations 127 + 128 applied to live HRme 2026-12-08** — apply before deploying code.
- After merge run `npm run embed:help` (new article `payroll_admin_access`).

## Payroll Module (`/dashboard/payroll`) — Business+

- `src/lib/ctc.ts` — CTC breakdown: PF caps, PT per state (10 states), TDS slabs FY 2025-26, Rebate u/s 87A
- Salary structure config per employee → auto-computes components
- Monthly run: draft → process → mark paid. LOP from approved unpaid leaves.
- Printable payslip (browser Print → PDF). Employee self-service "My Payslips" tab.
- **My Compensation tab** (employee-facing, always visible): reads the caller's salary_structure via `getMyCompensation` and renders CTC headline + full breakdown via `CTCBreakdownCard`. Empty state shown when admin hasn't configured the structure.
- `getSalaryStructures` is **admin or Payroll Admin** — anyone else receives `Unauthorized`. Use `getMyCompensation()` for employee-facing reads. `getPayrollRuns` + `getPayrollEntries` are also admin or Payroll Admin (P-006/P-007 wired 2026-05-17).

### Payroll audit overhaul (2026-05-17)
- **Regime toggle (P-003):** every salary structure picks `'new'` (default) or `'old'`. `additional_deductions_annual` is a single catch-all for old-regime 80C/80D/24/HRA-actual — admins compute externally and enter the annual total. Ignored in new regime.
- **Mid-FY joiner projection (P-002):** `processPayrollRun` calls `computeMonthsInFY(payMonth, date_of_joining)` per employee. Annual taxable = `(gross − PF) × monthsInFY − stdDed − extraDed`. Monthly TDS = `taxByRegime(annualTaxable) / monthsInFY`. Each entry snapshots `annual_taxable_income` + `months_in_fy` so admin bonus edits in `updatePayrollEntry` reuse the same divisor and base.
- **Bonus marginal tax (P-005):** `computeAdditionalTaxOnBonus(annualTaxable, bonus, regime)` returns `tax(annualTaxable + bonus) - tax(annualTaxable)`. Charged in full in the month the bonus is paid; idempotent on re-edit (bonus=0 collapses to 0).
- **PF cap (P-010):** `CTCBreakdown.pfCapped` is true when basic > ~₹15k/mo and the ₹1,800 statutory cap kicks in. UI footnote on the CTC card.
- **Audit trail (P-015/P-017/P-019):** `markPayrollPaid` records `paid_by`. `updatePayrollEntry` records `edited_by`, `edited_at`, `previous_net_pay`. `upsertSalaryStructure` writes `computed_at`.

### PRD 02 Phase 1 — Configurable ratios + line items + email payslips (shipped 2026-06-07)

- **Configurable salary-structure ratios** at Settings → Payroll: Basic %, HRA % metro, HRA % non-metro, Gratuity %. PF rate + cap, PT slabs, tax slabs, standard deduction, 87A rebate stay statutory.
- **`salary_structure_config` is append-only by `(org_id, effective_from)`** — re-saving the same effective_from upserts. `getActiveRatioConfig` reads the latest with `effective_from <= today`.
- **Existing salary structures DO NOT auto-recompute** when org config changes. Admin must click "Recompute all" or re-upsert each affected employee. PRD §7.1 mandates this — past payslips immutable.
- **`payroll_line_items`** replaces the single `payroll_entries.bonus` integer for new entries. Categories: bonus / allowance / reimbursement / other. `taxable: boolean` per row. Sums into `payroll_entries.total_line_items` (denormalised) and folds into TDS via `computeAdditionalTaxOnBonus` for taxable items.
- **`payroll_runs.structure_config_snapshot`** JSONB is frozen at process time. NULL for pre-PRD-02 runs (treat as default hard-coded ratios).
- **Payslip email** via React Email template (`payslip.tsx`). Trigger: (a) auto on `markPayrollPaid` via `waitUntil` — best-effort, never blocks; (b) on-demand "Send payslips" button. Status tracked in `payslip_deliveries` table per (entry, channel).
- **No PDF attachment in Phase 1** — email body is HTML inline. CTA links to in-app view where employees can browser-print to PDF.
- **`computeCTCBreakdown(ctc, state, isMetro, includeHra, taxRegime, additionalDeductions, config?)`** — new optional `config: RatioConfig` arg. `DEFAULT_RATIO_CONFIG = { basic_pct: 40, hra_pct_metro: 50, hra_pct_non_metro: 40, gratuity_pct: 4.81 }` matches historical hard-codes.
- **Reprocess of a draft run DROPS its line items** via `ON DELETE CASCADE`. Add line items only AFTER process, before paid. Phase 1 limitation; Phase 1.5 could preserve them.
- **Settings → Payroll CollapsibleSection** only renders when plan has `payroll` feature AND user is admin.

**Phase 1 gotchas:**
- Migrations 033–036 are idempotent and applied via Supabase MCP.
- `payroll_runs.structure_config_snapshot` NULL means pre-PRD-02 — treat as `DEFAULT_RATIO_CONFIG` if you read back.
- `payroll_line_items.taxable=false` items add to `net_pay` but NOT to taxable income — reimbursements don't get TDS.
- `markPayrollPaid` fires `sendPayslipEmail` via `waitUntil`. If `RESEND_API_KEY` is missing, the function logs and continues — `markPayrollPaid` still succeeds.
- `payslip_deliveries` is `UNIQUE (payroll_entry_id, channel)` — re-sending a payslip updates the existing row via upsert (so the "sent_at" reflects the LATEST send).
- All RLS policies use Clerk-JWT pattern (same as Attendance Phase 1).
- COMMENT ON COLUMN statements can't use `||` string concatenation when applied via Supabase's `apply_migration` MCP — collapse to single-string literals.
- Drift warning in `salary-structure-dialog` may false-positive when a future-dated config sits at `history[0]`. Acceptable for Phase 1 (advisory only).
- **`RAZORPAYX_CRED_ENCRYPTION_KEY` (Phase 2 prep)**: base64-encoded 32-byte AES-256 key used to encrypt RazorpayX API secrets + employee bank account numbers (Phase 2 in progress). MUST NOT change after data exists — rotation requires re-encrypting every row (Phase 3 envelope-encryption upgrade handles this). Missing/wrong key = AES auth-tag failure on decrypt = total disbursement outage. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Local: paste into `.env.local`. Production: Vercel env var. See `src/lib/crypto/aes-gcm.ts`.

### PRD 02 Phase 2 — RazorpayX disbursement (shipped 2026-06-08)

- **Customer-brings-own-RazorpayX model.** Each org signs up for their OWN RazorpayX account, completes KYC, gives JambaHR encrypted API credentials. Money flows from their RazorpayX wallet directly to their employees — JambaHR never holds funds.
- **AES-256-GCM encryption-at-rest** for all sensitive payroll data. Key in `RAZORPAYX_CRED_ENCRYPTION_KEY` env var (32-byte base64). Used for: RazorpayX API secrets, RazorpayX webhook secrets, employee bank account numbers + IFSC.
- **`razorpayx_credentials` (042)** — one row per org. Encrypted `key_secret_encrypted` + `webhook_secret_encrypted`. `account_id` is the RazorpayX merchant identifier — webhook handler uses it for per-org lookup.
- **`employee_bank_accounts` (043)** — encrypted `account_number_encrypted` + `ifsc_encrypted`. Visible-only fields: `account_number_last4` + `ifsc_first4`. SHA-256 `account_number_hash` for dedupe + cache key. RazorpayX Contact/Fund Account IDs persisted after `syncBeneficiary`.
- **`penny_drop_results` (044)** — 30-day cache per (org, account_hash) for ₹1 + name-match RazorpayX validation. Penny-drop costs ~₹2-3 per call; cache aggressively.
- **`disbursement_batches` (045)** — one batch per Pay Now attempt. Status: `preflight → awaiting_approval → approved → processing → completed | partial_failed | cancelled`. Idempotency key per batch.
- **`disbursement_items` (046)** — one row per (batch, employee). Status: `pending → queued → processing → paid | failed | cancelled | reversed`. Per-item RazorpayX `payout_id` and fee_paise tracked.
- **`disbursement_audit_log` (047)** — DPDP audit trail for every initiate/approve/cancel/retry/webhook_status_change/preflight_run.
- **`payroll_runs.status` extended (048)** — adds `disbursing` and `disbursement_failed` to the existing draft/processed/paid enum.
- **HTTP client at `src/lib/razorpayx.ts`** — typed wrappers around the RazorpayX REST API. No SDK; uses Node `fetch` with HTTP Basic auth. Bulk payout endpoint is `/payouts_batches` (TODO comment in code: verify against current RazorpayX docs at integration time; falls back to per-item `createPayout` loop if the endpoint changes).
- **Beneficiary lifecycle**: `syncBeneficiary` (`src/lib/payroll/sync-beneficiary.ts`, a plain module, never exported from an action file) creates RazorpayX Contact + Fund Account, fired via `waitUntil` after every `upsertMyBankAccount` / `upsertEmployeeBankAccount`. Bulk re-sync available from Settings → RazorpayX → "Re-sync all beneficiaries".
- **Maker-checker** enforced server-side in `approveDisbursement`. Default: a different admin must approve than the maker. Toggleable per-org via `razorpayx_credentials.single_person_approval_allowed`.
- **Wallet shortfall** — `runPreflight` returns shortfall amount; `initiateDisbursement` hard-blocks unless `override_wallet_shortfall: true`. (Phase 2.5: wire actual RazorpayX balance endpoint; currently `getWalletBalance` returns null and the shortfall gate is effectively bypassed — RazorpayX will reject the payout call with `insufficient_balance` if the wallet is short.)
- **Webhook at `/api/webhooks/razorpayx`**: per-org HMAC verification via `account_id` lookup → decrypt that org's webhook_secret → HMAC-SHA256 compare with `timingSafeEqual`. Reuses shared `webhook_events` table for dedupe.
- **`reconcileBatchAndRunStatus`** at `src/lib/payroll/disbursement-reconcile.ts` — shared helper used by both the webhook route AND `approveDisbursement`/`retryFailedPayouts`. Aggregates item statuses → updates batch.status + payroll_runs.status atomically.
- **Existing manual "Mark Paid"** stays available for non-RazorpayX customers. UI shows Pay Now button only when credentials exist.

**Phase 2 gotchas:**
- `RAZORPAYX_CRED_ENCRYPTION_KEY` **must NOT change** after data exists — rotating it requires re-encrypting every row (Phase 3 envelope-encryption upgrade handles this). Missing/wrong key = AES auth-tag failure on decrypt = total disbursement outage.
- `account_number` (RazorpayX virtual account) is stored in `razorpayx_credentials` as plaintext — it's NOT a secret (it's the destination wallet number, like an IBAN). The `account_number` ON `employee_bank_accounts` IS encrypted (it's the employee's bank account).
- `getWalletBalance()` in `disbursement.ts` is a placeholder returning `null`. RazorpayX balance endpoint should be confirmed at integration time and wired in Phase 2.5.
- Bulk payout endpoint `/payouts_batches` is the canonical mid-2026 path per `src/lib/razorpayx.ts`. If it 404s, `approveDisbursement` falls back to a per-item `createPayout` loop with derived idempotency keys.
- Maker-checker is the DEFAULT. Single-person mode (one admin both initiating and approving) requires the org admin to explicitly toggle `single_person_approval_allowed=true` in Settings → Payroll → RazorpayX.
- Penny-drop verification uses a 30-day cache. Bank-account changes invalidate the cache because the `account_number_hash` changes. Admin can force re-verify per row in the pre-flight dialog.
- Beneficiary sync resets to `pending` on every bank-account upsert. This is intentional — the encrypted ciphertext changes on every save (fresh IV) so we cannot reliably diff inputs. Re-sync queues automatically via `waitUntil`.
- `disbursement_items.razorpayx_payout_id` is the back-pointer used by the webhook to find the right item. The webhook also falls back to looking up by `reference_id` (which is set to the item's UUID at payout-time).
- DPDP compliance: bank account number stored encrypted + hashed. UI shows last-4 only. Every read of decrypted bank data is logged via `disbursement_audit_log` (action='bank_account_read') in the disbursement engine path.
- After P2's `.env.local` overwrite incident, `VOYAGE_API_KEY` is missing — restore it before re-running `npm run embed:help` to index the 6 new RazorpayX articles.

---

### Payroll engine (branch `feat/payroll-engine`, 2026-10-02) — configurable, date-effective, locked runs

**One calculation path.** Every payroll run goes through a pure engine (`@jambahr/shared/payroll/engine`). Orgs that set it up use their own settings, components and salary revisions. Everyone else runs on a legacy preset built from `salary_structures`, which reproduces the old `processPayrollRun` exactly for pay months before Sep 2026 (144-case parity test).

**Rules by pay month.** Rules are chosen by the run's **pay month**, never the processing date. JambaHR keeps global statutory rules (`statutory_rules`, `scope='global'`); an org override wins. **Statutory change:** EPFO wage ceiling ₹15,000 → **₹25,000 from pay month 2026-09** (Cabinet approval 16 Sep 2026; migration 121). August and earlier keep ₹15,000.

**Tables** (migrations 114–121, all live):

| Table / column | Purpose |
|---|---|
| `payroll_settings` | Per-org, versioned by month: gross-first or ctc-first, calendar or fixed days, LOP source and treatment, joiner proration, rounding |
| `payroll_components` | Per-org component master: earnings, deductions, employer contributions. Method is fixed, % of, balancing, statutory or manual. Each component can be switched on/off, shown on the slip or not, and ordered. |
| `statutory_rules` | EPF, ESI, PT, LWF, TDS params, validated by `RULE_PARAM_SCHEMAS` |
| `employee_salary_revisions` + `employee_salary_component_values` | Dated salary history plus per-employee overrides |
| `payroll_audit_log` | Append-only (trigger). Every payroll mutation writes to it; a failed audit write is an error. |
| `payroll_entries.snapshot` / `payroll_runs.settings_snapshot` / `payroll_runs.rule_versions` | Frozen at processing |
| `employees.{uan, pf_number, esic_number, work_location, payroll_excluded(+_reason)}`, `organizations.{address, pan, tan, pf_establishment_code, esi_code}` | Master data for the slip and for exclusions |

**Runs:**
- **Draft:** **Calculate** writes entries and can be repeated. A hand-set LOP or late-penalty day count (`edited_at`) and line items survive recalculation.
- **Process & lock:** freezes the snapshot.
- **Processed:** read-only. **Reopen** needs a reason and is audited, and only works before any payout batch exists. After that, corrections go into a later month.
- **Disbursing / paid:** can't be deleted.
- **Overtime push and late ladder:** they only touch draft runs.
- **CTC-first + EPF change:** CTC is fixed, so the higher employer PF reduces special allowance. Gross falls ₹1,200 and net ₹2,400 when Basic is above ₹15k. Gross-first orgs keep gross; their CTC rises instead.

**Settings → Payroll** (engine section): settings, components, statutory rules, and "Pay slip details". Each setting has a hover norm note (`packages/shared/src/payroll/norms.ts`, approved text). **Payroll → Salary structures** switches to the dated-revision editor with a live preview, but only for orgs with saved engine settings.

**Pay slips:**
- **Model:** one (`@jambahr/shared/payroll/payslip`), in the **October reference format**: Courier, framed, logo top-left, LABEL :value block, PARTICULARS EARNINGS | DEDUCTIONS, amount in words.
- **Org details:** `settings.payslip` {legalName, website, email, queryLine, showEmployerContributions}, `logo_url` (path in the `documents` bucket), address and codes.
- **Surfaces:** web view, `/api/payroll/payslips/[id]/pdf`, the email (PDF attached; also sent when a RazorpayX payout completes) and the mobile PDF. Older entries use the legacy adapter.

**Gotchas:**
- employees store gender as "female"/"Male" (normalise; `normalizeGender`).
- There's no leaving-date column, so leavers aren't prorated.
- Joiner/leaver proration skips off days at the month's edges. If every day before the joining date is a week-off or a non-optional holiday, the whole month is paid (likewise after a leaving date). The run supplies each employee's dates through `run.nonWorkingDates` (`src/lib/payroll/non-working-days.ts`). With no week-off policy at any level, the joiner is paid from the joining date and the run warns.
- `negative_leave_balance` LOP warns and expects manual days.
- `components` in ctc-first mode must be % of CTC, not GROSS.
- The mobile native payslip screen still uses the fixed Basic/HRA/Special DTO.

**Medialoop (live data, 2026-10-02):**
- Engine set up from pay month **2026-08** from their old-EPF sheet: gross-first, calendar days, LOP off, rupee rounding, HRA 50%, conveyance/LTA/commission per employee.
- Org rules: ESI (fixed gross ≤ ₹42k, on Basic), PT MH (sheet slabs + women < ₹25,001 exempt), LWF 0.
- 17 salaries set; Ashreya, Siddharth and Vinay are excluded (other company's payroll).
- Pay slip details and logo come from their Aug slip.
- August recomputes 17/17 to the sheet.
- **The August run itself isn't created yet:** it waits for this branch to deploy. The October structure (HRA 40%, new LTA/conveyance, no commission) will be set up live in the demo.

## Gotchas

Numbers are permanent: code comments and migrations cite them. Full index: [`gotchas.md`](gotchas.md).

- **#15** **CTC rounding**: `computeCTCBreakdown` rounds to nearest rupee. ₹1-2 differences between annual/monthly are expected.
- **#16** **Payroll LOP**: Only `unpaid` leave type triggers LOP. Paid/sick/casual leaves don't — admin can manually add LOP days per entry.
- **#17** **`salary_structures` missing columns**: Run `scripts/fix-salary-structures-columns.sql` if table was created before `include_hra`, `employer_pf_monthly`, `employer_gratuity_annual`, `updated_at` were added.
- **#18** **`salary_structures` unique constraint**: One per employee per org — upsert updates existing row.
- **#54** **Payroll RLS is now enabled but service role bypasses it**: migration `018` flipped `payroll_runs/payroll_entries/salary_structures` to RLS-on. All server actions use `createAdminSupabase()` (service role) which bypasses RLS by design — same pattern as JambaHire (gotcha #5). Policies are advisory; they activate the moment Clerk-JWT-to-Supabase wiring lands or the service-role key leaks.
- **#55** **Payroll `tax_regime` defaults to `'new'`**: existing salary_structures got `'new'` via migration 020 default. Admin must explicitly switch to `'old'` per employee. `additional_deductions_annual` is the **only** old-regime deduction input — there are NO separate 80C/80D/24/HRA-actual fields (intentional MVP scope). Admin pre-computes total externally.
- **#56** **Payroll TDS is regime-aware AND FY-aware**: `payroll_entries.tds` is NOT `salary_structures.tds_monthly` at process time. `processPayrollRun` recomputes per employee using `computeMonthsInFY(payMonth, date_of_joining)`. Mid-FY joiners get a lower TDS than the salary_structure preview suggests. The structure-level `tds_monthly` is config-time preview only.
- **#57** **`updatePayrollEntry` reads `annual_taxable_income` + `months_in_fy` from the entry**: do NOT recompute these from gross×12. Legacy entries (processed pre-2026-05-17) have NULL in those columns — the action falls back to gross×12 inline derivation in that case. Once a run is re-processed, snapshots populate.
- **#58** **`additional_deductions_annual` is silently ignored in new regime**: `computeCTCBreakdown` only subtracts it when `taxRegime === 'old'`. Admins can leave any value in the column without affecting new-regime tax. Field is conditionally shown in `salary-structure-dialog.tsx` only when the regime dropdown is `'old'`.
- **#59** **Bonus tax goes into the same `tds` field, not separately**: `updatePayrollEntry` sets `tds = baseTdsMonthly + bonusTax`. There's no `bonus_tax` column — the deduction is folded into total TDS. Reprocessing the run resets `tds` back to base (admin must re-add bonus).
