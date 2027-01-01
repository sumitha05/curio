import "server-only";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { concepts, relationships } from "@/db/schema";

/** What someone's brain is made of: what they return to, what holds it together, and what is slipping away. */
const NEEDED = 10; // topics, before there are patterns worth showing

export async function getInsights(userId: string) {
  const db = await getDb();
  const mine = and(eq(concepts.userId, userId), eq(concepts.exploreLater, false), eq(concepts.isSample, false));
  const links = sql<number>`(select count(*)::int from ${relationships} r where r.source_concept_id = ${concepts}.id or r.target_concept_id = ${concepts}.id)`;
  const topic = { id: concepts.id, title: concepts.title };
  const [all, strongest, slipping] = await Promise.all([
    db.select({ ...topic, tags: concepts.tags, links }).from(concepts).where(mine),
    db.select({ ...topic, revisions: concepts.revisions }).from(concepts).where(and(mine, sql`${concepts.revisions} > 0`)).orderBy(desc(concepts.revisions)).limit(5),
    db.select(topic).from(concepts).where(and(mine, eq(concepts.revisions, 0), isNotNull(concepts.revisedAt))).orderBy(desc(concepts.revisedAt)).limit(5),
  ]);
  const tags = new Map<string, number>();
  for (const tag of all.flatMap((one) => one.tags)) tags.set(tag, (tags.get(tag) ?? 0) + 1);
  return {
    topics: all.length,
    needed: NEEDED,
    enough: all.length >= NEEDED && (all.filter((one) => one.links > 0).length >= 3 || [...tags.values()].some((count) => count > 1)),
    tags: [...tags].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 6),
    hubs: all.filter((one) => one.links > 1).sort((a, b) => b.links - a.links).slice(0, 5).map(({ id, title, links }) => ({ id, title, links })),
    alone: all.filter((one) => one.links === 0).length,
    strongest,
    slipping,
  };
}
