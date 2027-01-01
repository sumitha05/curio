import "server-only";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { isTester } from "@/auth";
import { getDb } from "@/db";
import { concepts, relationships, users } from "@/db/schema";

// Curio Pro. Every Pro feature asks `hasPro` here on the server, so changing the app can't unlock anything.
// Nothing can be bought yet. When it can, the shop's confirmed purchase sets `plan` and `planUntil`, and the rest stays as it is.

/** A brain can have any colour with Pro, written like #9b6bff. */
export const isColor = (value: string) => /^#[0-9a-f]{6}$/.test(value);

type Plan = { plan: "free" | "pro"; planUntil: Date | null };
export const isPro = ({ plan, planUntil }: Plan) => plan === "pro" && (!planUntil || planUntil.getTime() > Date.now());

export async function hasPro(userId: string) {
  const db = await getDb();
  const [user] = await db.select({ plan: users.plan, planUntil: users.planUntil }).from(users).where(eq(users.id, userId));
  return !!user && isPro(user);
}

/** The colour someone gave their brain, while they have Pro. */
export async function getBrainColor(userId: string) {
  const db = await getDb();
  const [user] = await db.select({ plan: users.plan, planUntil: users.planUntil, color: users.brainColor }).from(users).where(eq(users.id, userId));
  return user && isPro(user) ? user.color : null;
}

/** Turns Pro on or off without paying, only for people who are on the list by name. */
export async function tryPro(userId: string, on: boolean) {
  const db = await getDb();
  const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId));
  if (!user || !isTester(user.email)) return false;
  await db.update(users).set({ plan: on ? "pro" : "free", planUntil: null }).where(eq(users.id, userId));
  return true;
}

/** What someone's brain is made of: what they return to, what holds it together, and what is slipping away. */
export async function getInsights(userId: string) {
  const db = await getDb();
  const mine = and(eq(concepts.userId, userId), eq(concepts.exploreLater, false));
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
    tags: [...tags].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 6),
    hubs: all.filter((one) => one.links > 1).sort((a, b) => b.links - a.links).slice(0, 5).map(({ id, title, links }) => ({ id, title, links })),
    alone: all.filter((one) => one.links === 0).length,
    strongest,
    slipping,
  };
}
