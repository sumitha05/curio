import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { concepts } from "@/db/schema";
import { covers, isId } from "@/lib/concepts";

// Going back over Master topics. It starts once there are enough of them. Each time a topic is remembered
// it comes back after a longer wait, and one that was forgotten comes back the next day.

export const MASTERS_NEEDED = 10;
const WAITS = [1, 3, 7, 14, 30, 60, 120]; // days
const DAY = 24 * 60 * 60 * 1000;

const wait = (revisions: number) => WAITS[Math.min(revisions, WAITS.length - 1)];

/** Master topics in the order to revise them, the longest overdue first. There are none until there are enough Master topics. */
export async function getRevision(userId: string) {
  const db = await getDb();
  const [masters, coverFor] = await Promise.all([
    db
      .select({ id: concepts.id, title: concepts.title, status: concepts.status, createdAt: concepts.createdAt, revisedAt: concepts.revisedAt, revisions: concepts.revisions })
      .from(concepts)
      .where(and(eq(concepts.userId, userId), eq(concepts.isMaster, true))),
    covers(userId),
  ]);
  const topics = masters
    .map(({ id, title, status, createdAt, revisedAt, revisions }) => ({ id, title, status, isMaster: true, ...coverFor(id), dueAt: new Date((revisedAt ?? createdAt).getTime() + wait(revisions) * DAY) }))
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
  const now = Date.now();
  const enough = masters.length >= MASTERS_NEEDED;
  return { masters: masters.length, needed: MASTERS_NEEDED, topics: enough ? topics : [], due: enough ? topics.filter((topic) => topic.dueAt.getTime() <= now).length : 0 };
}

/** Notes that a topic was revised. Returns how many days until it comes back, or null when there is no such Master topic. */
export async function recordRevision(userId: string, id: string, remembered: boolean) {
  if (!isId(id)) return null;
  const db = await getDb();
  const [topic] = await db
    .update(concepts)
    .set({ revisedAt: new Date(), revisions: remembered ? sql`${concepts.revisions} + 1` : 0 })
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId), eq(concepts.isMaster, true)))
    .returning({ title: concepts.title, revisions: concepts.revisions });
  return topic ? { title: topic.title, days: wait(topic.revisions) } : null;
}
