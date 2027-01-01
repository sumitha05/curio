import { notFound } from "next/navigation";
import { RecapStory } from "@/components/RecapStory";
import { getMe } from "@/lib/people";
import { getRecap } from "@/lib/recap";
import { requireUserId } from "@/lib/user";
import { getZone } from "@/lib/zone";

/** A month or a year, told in pages. */
export default async function RecapPage({ params }: PageProps<"/recaps/[period]">) {
  const userId = await requireUserId();
  const [recap, me] = await Promise.all([getRecap(userId, (await params).period, await getZone()), getMe(userId)]);
  if (!recap) notFound();
  return <RecapStory recap={recap} author={{ name: me.name, handle: me.handle ?? "", avatar: me.avatar }} color={me.brainColor} />;
}
