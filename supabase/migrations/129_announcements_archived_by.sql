-- 129: announcements.archived_by — who archived an announcement.
--
-- Deleting an announcement that has acknowledgements archives it (archived_at)
-- instead, and archived announcements are hidden everywhere. On 2026-12-11
-- Medialoop's three Diwali announcements were found archived with no way to
-- tell who did it (the server logs had expired). The admin UI now lists
-- archived announcements with a Restore button and shows who archived each.
--
-- Additive and nullable: rows archived before this stay NULL ("unknown").
-- Restore clears both columns. Apply BEFORE deploying the code that writes it.

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS archived_by uuid REFERENCES public.employees(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.announcements.archived_by IS 'Employee (admin) who archived the announcement. NULL when not archived, or archived before migration 129.';
