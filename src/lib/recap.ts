import "server-only";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { conceptImages, concepts, follows, likes, notes, relationships } from "@/db/schema";
import { covers } from "@/lib/concepts";
import { dayOf, knownZone } from "@/lib/progress";

// A recap looks back on a month ("2026-12") or a year ("2026") once it is over. It is worked out from when things were added, so nothing is stored.

const ENOUGH = 5; // topics and notes: with less there is too little to look back on
const DAY = 24 * 60 * 60 * 1000;
export const isPeriod = (period: string) => /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(period);

/** The period just before. */
function previous(period: string) {
  const [year, month] = period.split("-").map(Number);
  if (!month) return String(year - 1);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
}

async function readAll(userId: string, zone: string) {
  const db = await getDb();
  const [topics, written, links] = await Promise.all([
    db.select({ id: concepts.id, title: concepts.title, tags: concepts.tags, status: concepts.status, isMaster: concepts.isMaster, isPrivate: concepts.isPrivate, later: concepts.exploreLater, isSample: concepts.isSample, at: concepts.createdAt }).from(concepts).where(eq(concepts.userId, userId)),
    db.select({ conceptId: notes.conceptId, at: notes.createdAt }).from(notes).where(eq(notes.userId, userId)),
    db.select({ source: relationships.sourceConceptId, target: relationships.targetConceptId, at: relationships.createdAt }).from(relationships).where(eq(relationships.userId, userId)),
  ]);
  const dated = <T extends { at: Date }>(rows: T[]) => rows.map((row) => ({ ...row, day: dayOf(row.at, zone) }));
  const samples = new Set(topics.filter((topic) => topic.isSample).map((topic) => topic.id));
  return {
    topics: dated(topics.filter((topic) => !topic.later && !topic.isSample)),
    written: dated(written.filter((note) => !samples.has(note.conceptId))),
    links: dated(links.filter((link) => !samples.has(link.source) && !samples.has(link.target))),
  };
}

/** The months and years that are over and in which enough was added, the newest first. A year comes before its last month. */
export async function listRecaps(userId: string, wanted: string) {
  const zone = knownZone(wanted);
  const today = dayOf(new Date(), zone);
  const { topics, written, links } = await readAll(userId, zone);
  const found = new Map<string, { period: string; topics: number; notes: number }>();
  const add = (day: string, kind?: "topics" | "notes") => {
    for (const period of [day.slice(0, 4), day.slice(0, 7)]) {
      if (today.startsWith(period)) continue; // not over yet
      const one = found.get(period) ?? { period, topics: 0, notes: 0 };
      if (kind) one[kind]++;
      found.set(period, one);
    }
  };
  for (const { day } of topics) add(day, "topics");
  for (const { day } of written) add(day, "notes");
  for (const { day } of links) add(day);
  const order = ({ period }: { period: string }) => (period.length === 4 ? `${period}-99` : period);
  return [...found.values()].filter((one) => one.topics + one.notes >= ENOUGH).sort((a, b) => order(b).localeCompare(order(a)));
}

/** One recap, or null while that month or year isn't over or when nothing was added in it.
 * Topics that are "Only me" count in the numbers but are never named, because a recap is made to be shared. */
export async function getRecap(userId: string, period: string, wanted: string) {
  const zone = knownZone(wanted);
  if (!isPeriod(period) || period >= dayOf(new Date(), zone).slice(0, period.length)) return null;
  const db = await getDb();
  const [{ topics, written, links }, liked, followed, coverFor, photos] = await Promise.all([
    readAll(userId, zone),
    db.select({ at: likes.createdAt }).from(likes).innerJoin(concepts, eq(likes.conceptId, concepts.id)).where(eq(concepts.userId, userId)),
    db.select({ at: follows.createdAt }).from(follows).where(eq(follows.followedId, userId)),
    covers(userId),
    db.select({ id: conceptImages.id, at: conceptImages.createdAt }).from(conceptImages).innerJoin(concepts, eq(conceptImages.conceptId, concepts.id)).where(and(eq(conceptImages.userId, userId), isNotNull(conceptImages.noteId), eq(concepts.isPrivate, false))).orderBy(asc(conceptImages.createdAt)),
  ]);
  const inside = <T extends { day: string }>(rows: T[], when = period) => rows.filter((row) => row.day.startsWith(when));
  const during = (rows: { at: Date }[]) => rows.filter((row) => dayOf(row.at, zone).startsWith(period)).length;
  const [fresh, wrote, linked] = [inside(topics), inside(written), inside(links)];
  const added = [...fresh, ...wrote, ...linked].map((row) => row.day);
  if (added.length === 0) return null;

  const isYear = period.length === 4;
  const length = isYear ? 12 : new Date(Date.UTC(Number(period.slice(0, 4)), Number(period.slice(5)), 0)).getUTCDate();
  const parts = Array.from({ length }, () => 0); // how much was added each month of a year, or each day of a month
  for (const day of added) parts[Number(isYear ? day.slice(5, 7) : day.slice(8)) - 1]++;

  const days = [...new Set(added)].sort();
  let run = 0;
  let longest = 0;
  days.forEach((day, i) => {
    run = i > 0 && Date.parse(day) - Date.parse(days[i - 1]) === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
  });

  const tags = new Map<string, number>();
  for (const tag of fresh.filter((topic) => !topic.isPrivate).flatMap((topic) => topic.tags)) tags.set(tag, (tags.get(tag) ?? 0) + 1);

  // What is shown in pictures: topics with a photo first, then Master topics.
  const pictured = ({ id, title, status, isMaster }: (typeof topics)[number]) => ({ id, title, status, isMaster, ...coverFor(id) });
  const shown = fresh.filter((topic) => !topic.isPrivate).sort((a, b) => Number(!!coverFor(b.id).image) - Number(!!coverFor(a.id).image) || Number(b.isMaster) - Number(a.isMaster));

  // The topic that got the most: its notes and connections from that time.
  const grown = new Map<string, { notes: number; links: number }>();
  const grow = (id: string, kind: "notes" | "links") => {
    const one = grown.get(id) ?? { notes: 0, links: 0 };
    one[kind]++;
    grown.set(id, one);
  };
  for (const { conceptId } of wrote) grow(conceptId, "notes");
  for (const { source, target } of linked) {
    grow(source, "links");
    grow(target, "links");
  }
  const size = (id: string) => (grown.get(id)?.notes ?? 0) + (grown.get(id)?.links ?? 0);
  const [star] = topics.filter((topic) => !topic.isPrivate && size(topic.id) > 0).sort((a, b) => size(b.id) - size(a.id) || Number(b.isMaster) - Number(a.isMaster) || a.title.localeCompare(b.title));
  const before = inside(topics, previous(period)).length;
  return {
    period,
    topics: fresh.length,
    notes: wrote.length,
    connections: linked.length,
    before: before > 0 ? before : null, // new topics in the period before it
    parts,
    days: days.length,
    run: longest,
    tags: [...tags].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 5).map((one) => ({ ...one, topic: pictured(shown.find((topic) => topic.tags.includes(one.tag))!) })),
    shown: shown.slice(0, 9).map(pictured),
    photos: photos.filter((photo) => dayOf(photo.at, zone).startsWith(period)).slice(-6).map((photo) => photo.id), // from notes
    star: star ? { ...pictured(star), ...grown.get(star.id)! } : null,
    likes: during(liked),
    followers: during(followed),
  };
}
