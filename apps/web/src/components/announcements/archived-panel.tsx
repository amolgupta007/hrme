"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, ChevronDown, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { restoreAnnouncement, type ArchivedAnnouncement } from "@/actions/announcements";

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/**
 * Admin-only list of archived announcements (Delete archives any announcement
 * people had acknowledged). Restore brings one back with its acknowledgements.
 */
export function ArchivedAnnouncementsPanel({ archived }: { archived: ArchivedAnnouncement[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState(archived);
  React.useEffect(() => setItems(archived), [archived]);
  const [busy, setBusy] = React.useState<string | null>(null);

  if (items.length === 0) return null;

  async function restore(a: ArchivedAnnouncement) {
    setBusy(a.id);
    const res = await restoreAnnouncement(a.id);
    setBusy(null);
    if (!res.success) return void toast.error(res.error);
    setItems((prev) => prev.filter((x) => x.id !== a.id));
    toast.success(`“${a.title}” restored`);
    router.refresh();
  }

  return (
    <section className="rounded-xl border border-border bg-card" aria-label="Archived announcements">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <Archive className="h-4 w-4 text-muted-foreground" />
          Archived announcements
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{items.length}</span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t border-border">
          <p className="px-4 pt-3 text-xs text-muted-foreground">
            Only admins see this list. Restoring brings an announcement back for everyone, with its acknowledgements.
          </p>
          <ul className="divide-y divide-border">
            {items.map((a) => (
              <li key={a.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Posted {fmt(a.created_at)}
                    {a.created_by_name ? ` by ${a.created_by_name}` : ""} · Archived {fmt(a.archived_at)}
                    {a.archived_by_name ? ` by ${a.archived_by_name}` : ""}
                    {a.ack_required || a.acknowledged_count > 0 ? ` · ${a.acknowledged_count} acknowledged` : ""}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 self-start sm:self-auto"
                  disabled={busy === a.id}
                  onClick={() => restore(a)}
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  {busy === a.id ? "Restoring…" : "Restore"}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
