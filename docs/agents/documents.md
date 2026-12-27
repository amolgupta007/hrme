# Documents

> Covers: offer-letter templates, e-acknowledgement, notifications. Index and universal rules: [`AGENTS.md`](../../AGENTS.md).
> Text moved unchanged from the old root `CLAUDE.md` on 2026-12-27. Paths starting `src/` are under `apps/web/`.

## Document Templating / Offer Letters (`/dashboard/documents/*`) — Business+ — Phase 1 built 2026-07-04 (branch `feat/document-templating`)

Clause-based offer-letter / NDA / policy templates → issue to many employees with per-person `{{variables}}` → employee **e-acknowledges** (typed-name, NOT a certified signature) via a secure token link → immutable signed PDF + append-only `signed_records` audit (owner/admin only). Spec: `docs/prds/documents-feature.md`. Plan+reconciliation: `docs/planning/documents-feature-plan.md`.

- **Feature gate:** `document_templating` in `plans.ts` (Business tier). Sidebar "Offer Letters" (admin + Business, `FileSignature`). Public ack route `/documents/ack/[token]` added to `middleware.ts` public matcher.
- **Group-scoped, reconciled to real tenancy** (Clerk decoupled; group = superadmin overlay `company_groups`/`org_group_memberships`, migration 091): every table carries `org_id` + **nullable `group_id`** (stamped from `getOrgGroupId`). `resolveDocScope` (`src/lib/documents/scope.ts`) spans the group when grouped, else single-org; the **issuing entity** dropdown = group members (multi-entity issuance only lights up for grouped orgs — same model as attendance). Isolation is app-layer (service-role + `.eq(org_id)`/scope filter + `isAdmin`); RLS advisory (gotcha #5).
- **PDF:** `@react-pdf/renderer` (pure-Node, added to `serverComponentsExternalPackages`). Clauses are markdown → rendered via a subset parser (`src/lib/documents/markdown.ts`; react-pdf has no HTML engine) shared by the on-screen `MarkdownView` and the PDF. Draft `${orgId}/doc-drafts/${issuedId}.pdf` (mutable, upsert), signed `${orgId}/doc-signed/${issuedId}.pdf` (`upsert:false`, immutable) — both in the existing private `documents` bucket; new `getSignedDocUrl` helper (`storage.ts`).
- **Pluggable signature** (`src/lib/documents/signature/`): `SignatureProvider.finalize()`; P1 = `TypedAckProvider`. Phase 2 Aadhaar eSign (Digio/Leegality) drops in via the `signed_records.esign_*` columns — **no schema change**. DSC = kept-but-unplanned enum.
- **AI first draft** (`generate-clauses.ts`): copies the `screening/score.ts` idiom (prompt→`extractJson`→Zod→retry once), model `claude-sonnet-4-6`, `groupName` filled server-side. Always lands as an **editable draft, never auto-active** (activation validates every `{{token}}` against `document_variables`).
- **Acknowledgement flow** copies `signAgreement` (`contractor-agreements.ts`): `randomBytes(32).base64url` token, 30-day lazy-expire, IP/UA from `next/headers`. Fixed statement (`acknowledgement.ts`) frozen per signed record. Actions in `src/actions/documents-templating.ts` (public: `getIssuedDocumentForAck`/`acknowledgeIssuedDocument`/`declineIssuedDocument`).
- **Migrations 095-098 applied to live HRme DB** via MCP: 095 templates/clauses/library/variables, 096 issued_documents, 097 signed_records (append-only, no UPDATE/DELETE policy), 098 seeds 11 Indian-context system clauses. 3 help articles + 5 route-registry entries added (help-loader count 56→59).
- **v1 limits:** typed-ack only (no certified eSign); employees scoped to the active org (only the issuing *entity* varies across a group); never manually e2e'd in browser. `npm run build` green, `tests/documents/*` + assistant integrity green.

## Document acknowledgement notifications (2026-12-01, branch `claude/focused-thompson-l6sc9z`)

Uploading a company-wide document with "Requires employee acknowledgment" used to send nothing; staff first heard about it from the Monday `doc-reminders` cron.

- **Trigger:** `uploadDocument` with `space = company_wide` + ack required + the dialog's **"Email & notify employees now"** box (ticked by default; `notify_employees` form field). Rule: `shouldNotifyOnUpload` in `src/lib/documents/notify.ts`.
- **What goes out** (`notifyDocumentPublished`, plain module — gotcha #85): a `notifications` row of type `doc_ack` (`data.documentId`) + push for every employee not `terminated`/`inactive` (**uploader included**, `on_leave` included, anyone who already acknowledged excluded), and a Resend batch email (`document-published.tsx`, from `FROM_EMAIL`) to those with an email. Runs via `waitUntil`, never fails the upload.
- **Link:** `documentUrl(id)` = `/dashboard/documents?doc=<id>`. The page passes `focusDocId` to `DocumentsClient`, which switches tab, scrolls to and highlights the row, and opens the sign dialog for `type_name` docs still pending.
- **Sent once:** `documents.notified_at` (migration **126**) is claimed with a conditional update before sending. Admins get a **Notify employees** row button for ack docs never announced (uploaded unticked, or before this shipped); `scripts/notify-document.ts <id> [--send]` does the same from a terminal.
- **Weekly cron** skips documents announced in the last 3 days, and links straight to the document when only one is pending.
- **Web bell:** `getPendingCounts().latestDocumentToAck` — with one pending document the bell item reads `Acknowledge “<name>”` and deep-links to it.
