import { ActivityList } from "@/components/ActivityList";
import { StackPage } from "@/components/StackPage";
import { getActivity } from "@/lib/people";
import { requireUserId } from "@/lib/user";

/** Who followed you, and what others did with your topics. */
export default async function ActivityPage() {
  const events = await getActivity(await requireUserId());
  return (
    <StackPage title="Notifications" back="/profile">
      {events.length === 0 ? <p className="empty">Nothing yet. When someone follows your brain, or likes, saves or comments on one of your topics, you see it here.</p> : <ActivityList events={events} />}
    </StackPage>
  );
}
