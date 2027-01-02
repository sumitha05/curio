import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { concepts } from "@/db/schema";

// What someone new finds in their brain next to their own first topics: two Rabbit Holes, to show what those are for.
// Nobody else sees them, recaps leave them out, and they can be removed together. Changing one makes it a topic like any other.

const LATER = [
  { title: "The Voynich manuscript", shortDescription: "A 600-year-old book that nobody can read", tags: ["mystery"] },
  { title: "Why you can’t tickle yourself", shortDescription: "Does your brain know it’s coming?", tags: ["mind"] },
];

/** Adds the examples, unless there is already something in this brain. */
export async function addSamples(userId: string) {
  const db = await getDb();
  const [any] = await db.select({ id: concepts.id }).from(concepts).where(eq(concepts.userId, userId)).limit(1);
  if (any) return;
  const now = Date.now();
  await db.insert(concepts).values(LATER.map((hole, i) => ({ ...hole, userId, isSample: true, isPrivate: true, exploreLater: true, createdAt: new Date(now + i) })));
}

export async function removeSamples(userId: string) {
  const db = await getDb();
  await db.delete(concepts).where(and(eq(concepts.userId, userId), eq(concepts.isSample, true)));
}

/** Makes the examples topics like any other. */
export async function keepSamples(userId: string) {
  const db = await getDb();
  await db.update(concepts).set({ isSample: false }).where(and(eq(concepts.userId, userId), eq(concepts.isSample, true)));
}
