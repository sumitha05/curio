import "server-only";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { conceptImages, concepts, notes, relationships } from "@/db/schema";

const STEPS = 16;
const DAY = 24 * 60 * 60 * 1000;
export const dayOf = (at: Date, zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

export function knownZone(zone: string) {
  try {
    dayOf(new Date(), zone);
    return zone;
  } catch {
    return "UTC";
  }
}

/** What someone has built up: totals, how their topics grew since the first one, and the days in a row they added something. Days follow their `zone`. */
export async function getProgress(userId: string, wanted: string) {
  const zone = knownZone(wanted);
  const db = await getDb();
  const [topics, written, links, [{ images }]] = await Promise.all([
    db.select({ at: concepts.createdAt, later: concepts.exploreLater, isMaster: concepts.isMaster, revisedAt: concepts.revisedAt }).from(concepts).where(eq(concepts.userId, userId)),
    db.select({ at: notes.createdAt }).from(notes).where(eq(notes.userId, userId)),
    db.select({ at: relationships.createdAt }).from(relationships).where(eq(relationships.userId, userId)),
    db.select({ images: sql<number>`count(*)::int` }).from(conceptImages).where(and(eq(conceptImages.userId, userId), isNotNull(conceptImages.noteId))),
  ]);

  const active = new Set([...topics.flatMap((t) => (t.revisedAt ? [t.at, t.revisedAt] : [t.at])), ...written.map((n) => n.at), ...links.map((l) => l.at)].map((at) => dayOf(at, zone)));
  // Whole days are counted as dates, so a change of the clocks can't skip or repeat one.
  const today = Date.parse(dayOf(new Date(), zone));
  const isActive = (daysAgo: number) => active.has(new Date(today - daysAgo * DAY).toISOString().slice(0, 10));
  let streak = 0;
  for (let ago = isActive(0) ? 0 : 1; isActive(ago); ago++) streak++; // today still counts as open until it is over

  const started = topics.filter((t) => !t.later);
  const now = Date.now();
  const since = started.length > 0 ? Math.min(...started.map((t) => t.at.getTime())) : now;
  return {
    topics: started.length,
    masters: started.filter((t) => t.isMaster).length,
    connections: links.length,
    notes: written.length,
    images,
    streak,
    week: Array.from({ length: 7 }, (_, i) => isActive(6 - i)), // the last one is today
    since: new Date(since).toISOString(),
    recent: started.filter((t) => t.at.getTime() > now - 7 * DAY).length,
    growth: Array.from({ length: STEPS }, (_, i) => started.filter((t) => t.at.getTime() <= since + ((now - since) * (i + 1)) / STEPS).length), // from then until now
  };
}
