-- 126: documents.notified_at — when employees were emailed + notified about a
-- company-wide document that needs acknowledgement.
--
-- Used as a one-shot claim: notifyDocumentPublished() sets it with
-- `update … where notified_at is null returning …`, so a document is announced
-- at most once (upload, the "Notify employees" button and the backfill script
-- all go through the same claim). The weekly doc-reminders cron also skips a
-- document whose notified_at is within the last 3 days.
--
-- Additive and nullable: existing documents stay NULL (never announced).
-- Apply BEFORE deploying the code that reads it.

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS notified_at timestamptz;

COMMENT ON COLUMN public.documents.notified_at IS 'When employees were emailed and notified about this document (acknowledgement request). NULL = never announced.';
