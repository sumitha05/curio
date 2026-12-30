import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { concepts, relationships } from "@/db/schema";
import { LED_TO_DISCOVER } from "@/lib/relationships";
import { requireUserId } from "@/lib/user";

type Topic = { id: string; title: string; shortDescription: string; isMaster: boolean };
type Discovery = Topic & { discoveries: Discovery[] };

export default async function DiscoveriesPage() {
  const userId = await requireUserId();
  const db = await getDb();
  const [topics, links] = await Promise.all([
    db
      .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, isMaster: concepts.isMaster })
      .from(concepts)
      .where(eq(concepts.userId, userId))
      .orderBy(asc(concepts.createdAt)),
    db
      .select({ from: relationships.sourceConceptId, to: relationships.targetConceptId })
      .from(relationships)
      .where(and(eq(relationships.userId, userId), eq(relationships.relationshipType, LED_TO_DISCOVER)))
      .orderBy(asc(relationships.createdAt)),
  ]);

  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  const foundFrom = new Map<string, string[]>();
  for (const link of links) foundFrom.set(link.from, [...(foundFrom.get(link.from) ?? []), link.to]);

  // Follow the trail from a topic. Another Master topic is listed but not opened up, since it has
  // its own card. `seen` lists each topic once per card and stops loops.
  function trail(id: string, seen: Set<string>): Discovery[] {
    const found = (foundFrom.get(id) ?? []).flatMap((childId) => {
      const topic = byId.get(childId);
      if (!topic || seen.has(childId)) return [];
      seen.add(childId);
      return [topic];
    });
    return found.map((topic) => ({ ...topic, discoveries: topic.isMaster ? [] : trail(topic.id, seen) }));
  }

  const masters = topics.filter((topic) => topic.isMaster).reverse();

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8">
      <div>
        <h1 className="display text-[35px] leading-[43px]">Discoveries</h1>
        <p className="text-muted">Your Master topics, and what each one led you to.</p>
      </div>

      {masters.length === 0 ? (
        <p className="max-w-xl rounded-[14px] border border-dashed border-dash p-8 text-muted">
          No Master topics yet.{" "}
          <Link href="/capture" className="text-white underline">
            Capture one
          </Link>{" "}
          with “Master topic” selected, or open a saved concept and change its topic type.
        </p>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-4">
          {masters.map((master) => {
            const discoveries = trail(master.id, new Set([master.id]));
            return (
              <li key={master.id} className="flex flex-col gap-4 rounded-[14px] bg-panel p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-52 flex-1">
                    <h2 className="display text-[26px] leading-[32px]">
                      <Link href={`/concepts/${master.id}`} className="hover:underline">
                        {master.title}
                      </Link>
                    </h2>
                    {master.shortDescription && <p className="text-muted">{master.shortDescription}</p>}
                  </div>
                  <Link href={`/capture?from=${master.id}`} aria-label={`Add a discovery to ${master.title}`} className="btn btn-secondary">
                    Add discovery
                  </Link>
                </div>
                {discoveries.length > 0 ? <Trail discoveries={discoveries} /> : <p className="text-muted">Nothing found from here yet.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Trail({ discoveries }: { discoveries: Discovery[] }) {
  return (
    <ol className="flex flex-col border-l border-dash pl-4">
      {discoveries.map((topic) => (
        <li key={topic.id}>
          <Link href={`/concepts/${topic.id}`} className="flex min-h-11 items-center gap-2 hover:underline">
            {topic.title}
            {topic.isMaster && <span className="rounded-full bg-chip px-2 py-0.5 text-xs text-soft">Master topic</span>}
          </Link>
          {topic.discoveries.length > 0 && <Trail discoveries={topic.discoveries} />}
        </li>
      ))}
    </ol>
  );
}
