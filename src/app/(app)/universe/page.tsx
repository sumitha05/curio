import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EmptyBrain } from "@/components/EmptyBrain";
import { GraphView } from "@/components/GraphView";
import { PageTransition } from "@/components/PageTransition";
import { getGraph } from "@/lib/concepts";
import { getBrainColor, getOrbit } from "@/lib/people";
import { listRecaps } from "@/lib/recap";
import { isNews, SEEN, seenIn } from "@/lib/recap-words";
import { requireUserId } from "@/lib/user";
import { needsWelcome } from "@/lib/welcome";
import { getZone } from "@/lib/zone";

export default async function UniversePage({ searchParams }: PageProps<"/universe">) {
  const userId = await requireUserId();
  if (await needsWelcome(userId)) redirect("/welcome");
  const [graph, tint, orbit, recaps, { added }, jar] = await Promise.all([getGraph(userId), getBrainColor(userId), getOrbit(userId), getZone().then((zone) => listRecaps(userId, zone)), searchParams, cookies()]);
  const seen = seenIn(jar.get(SEEN)?.value);
  // The newest recap that hasn't been opened yet. A year goes first.
  const news = recaps.find(({ period }) => isNews(period) && !seen.includes(period)) ?? null;
  return (
    <PageTransition>
      {graph.concepts.length === 0 ? <EmptyBrain tint={tint} /> : <GraphView {...graph} tint={tint} orbit={orbit.people} news={news} added={typeof added === "string" ? added : null} />}
    </PageTransition>
  );
}
