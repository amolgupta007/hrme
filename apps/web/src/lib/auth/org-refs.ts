import type { createAdminSupabase } from "@/lib/supabase/server";

type Sb = ReturnType<typeof createAdminSupabase>;

export type OrgRef = {
  table: "employees" | "departments" | "locations" | "jobs" | "applications" | "candidates" | "training_courses";
  /** Ids as they came from the browser. Empty, null and undefined are ignored. */
  ids: string | null | undefined | Array<string | null | undefined>;
  /** Used in the error, e.g. "Department" gives "Department not found". */
  label: string;
};

const CHUNK = 100;

/**
 * Prove that ids received from the browser belong to the caller's org before
 * they are used or stored as links. The service-role client bypasses RLS and a
 * foreign key only proves that a row exists, not whose it is.
 *
 * Returns an error message, or null when every id is the org's own. A failed
 * read is an error too, never "fine".
 */
export async function checkOrgRefs(sb: Sb, orgId: string, refs: OrgRef[]): Promise<string | null> {
  for (const ref of refs) {
    const list = Array.isArray(ref.ids) ? ref.ids : [ref.ids];
    const ids = [...new Set(list.filter((id): id is string => !!id))];
    for (let i = 0; i < ids.length; i += CHUNK) {
      const chunk = ids.slice(i, i + CHUNK);
      const { data, error } = await (sb as any).from(ref.table).select("id").in("id", chunk).eq("org_id", orgId);
      if (error) return `Could not check ${ref.label.toLowerCase()}. Please try again.`;
      if ((data ?? []).length !== chunk.length) return `${ref.label} not found`;
    }
  }
  return null;
}
