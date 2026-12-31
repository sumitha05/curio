import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { CONCEPT_STATUSES, type ConceptStatus, conceptImages, concepts, conceptSources, relationships, sources } from "@/db/schema";
import { LED_TO_DISCOVER } from "@/lib/relationships";

// Everything the website and the mobile API do with concepts. Each function takes the
// signed-in user's id and only ever touches that user's rows.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

const like = (q: string) => `%${q.replace(/[%_\\]/g, "\\$&")}%`;

export function toStatus(value: string): ConceptStatus {
  return CONCEPT_STATUSES.includes(value as ConceptStatus) ? (value as ConceptStatus) : "unverified";
}

function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Concepts whose title contains the query: used to find topics that already exist. */
export async function searchTitles(userId: string, query: string) {
  const q = query.trim();
  if (q.length < 2) return [];
  const db = await getDb();
  return db
    .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, isMaster: concepts.isMaster })
    .from(concepts)
    .where(and(eq(concepts.userId, userId), ilike(concepts.title, like(q))))
    .orderBy(asc(concepts.title))
    .limit(6);
}

export async function listConcepts(userId: string, query = "") {
  const q = query.trim();
  const db = await getDb();
  return db
    .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, isMaster: concepts.isMaster })
    .from(concepts)
    .where(
      and(
        eq(concepts.userId, userId),
        q ? or(ilike(concepts.title, like(q)), ilike(concepts.shortDescription, like(q)), ilike(concepts.detailedNotes, like(q))) : undefined,
      ),
    )
    .orderBy(desc(concepts.updatedAt));
}

export type Capture = {
  conceptId: string;
  title: string;
  shortDescription: string;
  detailedNotes: string;
  status: string;
  isMaster: boolean;
  sourceUrl: string;
  fromConceptId: string;
};

/**
 * Saves a capture. If it names a concept that already exists (picked from the suggestions,
 * or typed with the same title), the new note and source are added to that concept instead
 * of creating a duplicate. Returns null when there is no title.
 */
export async function captureConcept(userId: string, input: Capture) {
  const { title, shortDescription, detailedNotes, isMaster } = input;
  if (!title && !isId(input.conceptId)) return null;

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(concepts)
    .where(
      and(
        eq(concepts.userId, userId),
        isId(input.conceptId) ? eq(concepts.id, input.conceptId) : sql`lower(${concepts.title}) = lower(${title})`,
      ),
    )
    .limit(1);
  if (!existing && !title) return null;

  let id: string;
  if (existing) {
    id = existing.id;
    const addition = [shortDescription, detailedNotes].filter(Boolean).join("\n\n");
    const fillsDescription = addition !== "" && existing.shortDescription === "" && detailedNotes === "";
    await db
      .update(concepts)
      .set({
        shortDescription: fillsDescription ? addition : existing.shortDescription,
        detailedNotes: fillsDescription || addition === "" ? existing.detailedNotes : [existing.detailedNotes, addition].filter(Boolean).join("\n\n"),
        // Child is only the default here, so it never turns a Master topic back into a Child.
        isMaster: existing.isMaster || isMaster,
        updatedAt: new Date(),
      })
      .where(eq(concepts.id, existing.id));
  } else {
    const [concept] = await db
      .insert(concepts)
      .values({ userId, title, shortDescription, detailedNotes, status: toStatus(input.status), isMaster })
      .returning({ id: concepts.id });
    id = concept.id;
  }

  const url = safeUrl(input.sourceUrl);
  if (url) {
    const [source] = await db
      .insert(sources)
      .values({ userId, title: new URL(url).hostname, url })
      .returning({ id: sources.id });
    await db.insert(conceptSources).values({ conceptId: id, sourceId: source.id });
  }

  // "Came up while exploring": link the topic being explored to this one.
  let exploringId: string | null = null;
  if (isId(input.fromConceptId) && input.fromConceptId !== id) {
    const [from] = await db
      .select({ id: concepts.id })
      .from(concepts)
      .where(and(eq(concepts.id, input.fromConceptId), eq(concepts.userId, userId)));
    if (from) {
      exploringId = from.id;
      await db
        .insert(relationships)
        .values({ userId, sourceConceptId: from.id, targetConceptId: id, relationshipType: LED_TO_DISCOVER })
        .onConflictDoNothing();
    }
  }

  // A new Master topic starts an exploration, so the next capture begins from it.
  return { id, title: existing?.title ?? title, existed: Boolean(existing), nextFromId: isMaster ? id : exploringId };
}

export type ConceptEdit = { title: string; shortDescription: string; detailedNotes: string; status: string; isMaster: boolean };

export async function editConcept(userId: string, id: string, input: ConceptEdit) {
  if (!isId(id)) return false;
  const db = await getDb();
  const updated = await db
    .update(concepts)
    .set({ ...input, status: toStatus(input.status), updatedAt: new Date() })
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId)))
    .returning({ id: concepts.id });
  return updated.length > 0;
}

export async function removeConcept(userId: string, id: string) {
  if (!isId(id)) return;
  const db = await getDb();
  await db.delete(concepts).where(and(eq(concepts.id, id), eq(concepts.userId, userId)));
}

/** One concept with its connections and sources, or null. */
export async function getConcept(userId: string, id: string) {
  if (!isId(id)) return null;
  const db = await getDb();
  const [concept] = await db
    .select()
    .from(concepts)
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId)));
  if (!concept) return null;

  const [linkedSources, images, rows, typeRows] = await Promise.all([
    db
      .select({ id: sources.id, title: sources.title, url: sources.url })
      .from(conceptSources)
      .innerJoin(sources, eq(conceptSources.sourceId, sources.id))
      .where(eq(conceptSources.conceptId, id)),
    db
      .select({ id: conceptImages.id })
      .from(conceptImages)
      .where(and(eq(conceptImages.conceptId, id), eq(conceptImages.userId, userId)))
      .orderBy(asc(conceptImages.createdAt)),
    db
      .select()
      .from(relationships)
      .where(and(eq(relationships.userId, userId), or(eq(relationships.sourceConceptId, id), eq(relationships.targetConceptId, id))))
      .orderBy(asc(relationships.createdAt)),
    db.selectDistinct({ type: relationships.relationshipType }).from(relationships).where(eq(relationships.userId, userId)),
  ]);

  const otherIds = [...new Set(rows.map((r) => (r.sourceConceptId === id ? r.targetConceptId : r.sourceConceptId)))];
  const others = otherIds.length
    ? await db
        .select({ id: concepts.id, title: concepts.title })
        .from(concepts)
        .where(and(eq(concepts.userId, userId), inArray(concepts.id, otherIds)))
    : [];
  const titles = new Map(others.map((o) => [o.id, o.title]));

  return {
    concept: {
      id: concept.id,
      title: concept.title,
      shortDescription: concept.shortDescription,
      detailedNotes: concept.detailedNotes,
      status: concept.status,
      isMaster: concept.isMaster,
    },
    connections: rows.map((r) => {
      const outgoing = r.sourceConceptId === id;
      const otherId = outgoing ? r.targetConceptId : r.sourceConceptId;
      return { id: r.id, outgoing, type: r.relationshipType, explanation: r.explanation, otherId, otherTitle: titles.get(otherId) ?? "" };
    }),
    sources: linkedSources,
    images,
    usedTypes: typeRows.map((t) => t.type),
  };
}

export const MAX_IMAGES = 12;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export type ImageError = "not-found" | "image-invalid" | "image-limit";

/** Adds a base64 JPEG to a concept. The phone and the website both shrink photos before sending them. */
export async function addImage(userId: string, conceptId: string, base64: string): Promise<{ id: string } | { error: ImageError }> {
  if (!isId(conceptId)) return { error: "not-found" };
  const bytes = Buffer.from(base64, "base64");
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isJpeg || bytes.length > MAX_IMAGE_BYTES) return { error: "image-invalid" };

  const db = await getDb();
  const [concept] = await db
    .select({ images: sql<number>`(select count(*)::int from ${conceptImages} where ${conceptImages.conceptId} = ${conceptId})` })
    .from(concepts)
    .where(and(eq(concepts.id, conceptId), eq(concepts.userId, userId)));
  if (!concept) return { error: "not-found" };
  if (concept.images >= MAX_IMAGES) return { error: "image-limit" };

  // Sent as base64 text, which both database drivers handle the same way.
  const [image] = await db
    .insert(conceptImages)
    .values({ userId, conceptId, data: sql`decode(${bytes.toString("base64")}, 'base64')` })
    .returning({ id: conceptImages.id });
  return image;
}

export async function getImage(userId: string, id: string): Promise<Buffer | null> {
  if (!isId(id)) return null;
  const db = await getDb();
  const [image] = await db
    .select({ base64: sql<string>`encode(${conceptImages.data}, 'base64')` })
    .from(conceptImages)
    .where(and(eq(conceptImages.id, id), eq(conceptImages.userId, userId)));
  return image ? Buffer.from(image.base64, "base64") : null;
}

export async function removeImage(userId: string, id: string) {
  if (!isId(id)) return;
  const db = await getDb();
  await db.delete(conceptImages).where(and(eq(conceptImages.id, id), eq(conceptImages.userId, userId)));
}

/** Pictures never change once saved, so the viewer's own device may keep them. */
export function imageResponse(image: Buffer | null) {
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}

export type ConnectionError = "missing" | "self" | "duplicate";

export async function connect(
  userId: string,
  sourceId: string,
  input: { targetId: string; relationshipType: string; explanation: string },
): Promise<ConnectionError | null> {
  const { targetId, relationshipType, explanation } = input;
  if (!isId(sourceId) || !isId(targetId) || !relationshipType) return "missing";
  if (targetId === sourceId) return "self";

  const db = await getDb();
  const owned = await db
    .select({ id: concepts.id })
    .from(concepts)
    .where(and(eq(concepts.userId, userId), inArray(concepts.id, [sourceId, targetId])));
  if (owned.length !== 2) return "missing";

  const inserted = await db
    .insert(relationships)
    .values({ userId, sourceConceptId: sourceId, targetConceptId: targetId, relationshipType, explanation })
    .onConflictDoNothing()
    .returning({ id: relationships.id });
  return inserted.length === 0 ? "duplicate" : null;
}

export async function editConnection(
  userId: string,
  id: string,
  input: { relationshipType: string; explanation: string },
): Promise<ConnectionError | null> {
  if (!isId(id) || !input.relationshipType) return "missing";
  const db = await getDb();
  try {
    await db
      .update(relationships)
      .set(input)
      .where(and(eq(relationships.id, id), eq(relationships.userId, userId)));
  } catch {
    return "duplicate";
  }
  return null;
}

export async function removeConnection(userId: string, id: string) {
  if (!isId(id)) return;
  const db = await getDb();
  await db.delete(relationships).where(and(eq(relationships.id, id), eq(relationships.userId, userId)));
}

export async function getGraph(userId: string) {
  const db = await getDb();
  const [conceptRows, relationshipRows] = await Promise.all([
    db
      .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription })
      .from(concepts)
      .where(eq(concepts.userId, userId)),
    db
      .select({
        id: relationships.id,
        source: relationships.sourceConceptId,
        target: relationships.targetConceptId,
        type: relationships.relationshipType,
        explanation: relationships.explanation,
      })
      .from(relationships)
      .where(eq(relationships.userId, userId)),
  ]);
  return { concepts: conceptRows, relationships: relationshipRows };
}

type Topic = { id: string; title: string; shortDescription: string; isMaster: boolean };
export type Discovery = Topic & { discoveries: Discovery[] };

/** Master topics, newest first, each with the trail of topics it led to. */
export async function getDiscoveries(userId: string): Promise<Discovery[]> {
  const db = await getDb();
  const [topics, links] = await Promise.all([
    db
      .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, isMaster: concepts.isMaster })
      .from(concepts)
      .where(eq(concepts.userId, userId))
      .orderBy(desc(concepts.createdAt)),
    db
      .select({ from: relationships.sourceConceptId, to: relationships.targetConceptId })
      .from(relationships)
      .where(and(eq(relationships.userId, userId), eq(relationships.relationshipType, LED_TO_DISCOVER)))
      .orderBy(asc(relationships.createdAt)),
  ]);

  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  const foundFrom = new Map<string, string[]>();
  for (const link of links) foundFrom.set(link.from, [...(foundFrom.get(link.from) ?? []), link.to]);

  // Another Master topic is listed but not opened up, since it has its own card.
  // `seen` lists each topic once per card and stops loops.
  function trail(id: string, seen: Set<string>): Discovery[] {
    const found = (foundFrom.get(id) ?? []).flatMap((childId) => {
      const topic = byId.get(childId);
      if (!topic || seen.has(childId)) return [];
      seen.add(childId);
      return [topic];
    });
    return found.map((topic) => ({ ...topic, discoveries: topic.isMaster ? [] : trail(topic.id, seen) }));
  }

  return topics.filter((topic) => topic.isMaster).map((master) => ({ ...master, discoveries: trail(master.id, new Set([master.id])) }));
}
