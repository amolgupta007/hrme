import { listAnnouncements, listArchivedAnnouncements } from "@/actions/announcements";
import { getCurrentUser, isAdmin } from "@/lib/current-user";
import { AnnouncementsClient } from "@/components/announcements/announcements-client";

export default async function AnnouncementsPage() {
  const user = await getCurrentUser();
  const admin = !!user && isAdmin(user.role);
  const [result, archivedResult] = await Promise.all([
    listAnnouncements(),
    admin ? listArchivedAnnouncements() : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <AnnouncementsClient
        announcements={result.success ? result.data : []}
        role={user?.role ?? "employee"}
        loadError={result.success ? null : result.error}
        archived={archivedResult && archivedResult.success ? archivedResult.data : []}
      />
    </div>
  );
}
