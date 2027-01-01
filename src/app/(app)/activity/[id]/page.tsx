import { notFound, redirect } from "next/navigation";
import { getMe, getSharedTopic } from "@/lib/people";
import { requireUserId } from "@/lib/user";

/** Opens one of your topics the way others see it, with its likes and comments. Without a shared brain it opens the topic itself. */
export default async function ActivityTopicPage({ params }: PageProps<"/activity/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const [me, topic] = await Promise.all([getMe(userId), getSharedTopic(userId, id)]);
  if (!topic) notFound();
  redirect(me.handle ? `/u/${me.handle}/${id}` : `/concepts/${id}`);
}
