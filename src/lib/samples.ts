import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { concepts, notes, relationships } from "@/db/schema";
import { LED_TO_DISCOVER } from "@/lib/relationships";

// What someone new finds in their brain: two topics with a note each, and two Rabbit Holes, to show how Curio works.
// Nobody else sees them, recaps leave them out, and they can be removed together. Changing one makes it a topic like any other.

const SKY = {
  title: "Why the sky is blue",
  shortDescription: "Air scatters blue light more than red",
  tags: ["light", "sky"],
  status: "verified" as const,
  isMaster: true,
  note: "<p>Sunlight is made of every colour. Air sends the <b>blue</b> part off in all directions, so it reaches your eyes from the whole sky.</p><p><i>This is an example note. Write down what you found in your own words, and add photos or a link if you like.</i></p>",
};
const SUNSET = {
  title: "Why sunsets are red",
  shortDescription: "The same light, after a longer trip",
  tags: ["light", "sky"],
  status: "unverified" as const,
  isMaster: false,
  note: "<p>When the Sun is low, its light crosses much more air. Most of the blue is scattered away before it gets to you, and the <b>reds and oranges</b> are left.</p><p><i>The blue sky led to this one, so the two are connected. That is how your brain grows.</i></p>",
};
const LATER = [
  { title: "The Voynich manuscript", shortDescription: "A 600-year-old book that nobody can read", tags: ["mystery"] },
  { title: "Why you can’t tickle yourself", shortDescription: "Does your brain know it’s coming?", tags: ["mind"] },
];

/** Adds the examples, unless there is already something in this brain. */
export async function addSamples(userId: string) {
  const db = await getDb();
  const [any] = await db.select({ id: concepts.id }).from(concepts).where(eq(concepts.userId, userId)).limit(1);
  if (any) return;
  const own = { userId, isSample: true, isPrivate: true };
  const now = Date.now();
  const topics = [SKY, SUNSET].map(({ note, ...topic }, i) => ({ ...topic, ...own, id: randomUUID(), note, createdAt: new Date(now + i) }));
  const [sky, sunset] = topics;
  await db.insert(concepts).values([
    ...topics.map(({ id, title, shortDescription, tags, status, isMaster, createdAt }) => ({ ...own, id, title, shortDescription, tags, status, isMaster, createdAt })),
    ...LATER.map((hole, i) => ({ ...hole, ...own, exploreLater: true, createdAt: new Date(now + 2 + i) })),
  ]);
  await db.insert(notes).values(topics.map(({ id, note }) => ({ userId, conceptId: id, body: note })));
  await db.insert(relationships).values({ userId, sourceConceptId: sky.id, targetConceptId: sunset.id, relationshipType: LED_TO_DISCOVER });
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
