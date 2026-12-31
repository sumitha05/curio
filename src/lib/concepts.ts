import "server-only";
import { and, arrayContains, asc, desc, eq, exists, gt, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { CONCEPT_STATUSES, type ConceptStatus, conceptImages, concepts, conceptSources, notes, relationships, sources } from "@/db/schema";
import { LED_TO_DISCOVER } from "@/lib/relationships";
import { cleanNote, fromPlainText } from "@/lib/rich-text";
import { cleanTags } from "@/lib/tags";

// Everything the website and the mobile API do with concepts. Each function takes the
// signed-in user's id and only ever touches that user's rows.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** The user's topics, without the Rabbit Holes, which are kept apart until they are started. */
const startedBy = (userId: string) => and(eq(concepts.userId, userId), eq(concepts.exploreLater, false));

/** What lists show of a topic. */
const summary = { id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, isMaster: concepts.isMaster, status: concepts.status, tags: concepts.tags };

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

const hasTagLike = (q: string) => sql`array_to_string(${concepts.tags}, ',') ilike ${like(q)}`;

/** Concepts whose title contains the query. `byTag` also looks at tags, for finding a topic rather than checking whether its name is taken. */
export async function searchTitles(userId: string, query: string, byTag = false) {
  const q = query.trim();
  if (q.length < 2) return [];
  const db = await getDb();
  return db
    .select(summary)
    .from(concepts)
    .where(and(startedBy(userId), byTag ? matchesNameOrTag(q) : ilike(concepts.title, like(q))))
    .orderBy(asc(concepts.title))
    .limit(6);
}

/** "#space" only looks at tags. */
const matchesNameOrTag = (q: string) => (q.startsWith("#") ? hasTagLike(q.slice(1)) : or(ilike(concepts.title, like(q)), hasTagLike(q)));

export type ListOptions = { tag?: string; kind?: string; status?: string; sort?: string };

export async function listConcepts(userId: string, query = "", { tag, kind, status, sort }: ListOptions = {}) {
  const q = query.trim();
  const db = await getDb();
  const inNotes = exists(db.select({ id: notes.id }).from(notes).where(and(eq(notes.conceptId, concepts.id), sql`regexp_replace(${notes.body}, '<[^>]*>', ' ', 'g') ilike ${like(q)}`)));
  return db
    .select(summary)
    .from(concepts)
    .where(
      and(
        tag || q.startsWith("#") ? eq(concepts.userId, userId) : startedBy(userId), // a tag also finds what is waiting in Rabbit Holes
        q ? (q.startsWith("#") ? hasTagLike(q.slice(1)) : or(matchesNameOrTag(q), ilike(concepts.shortDescription, like(q)), inNotes)) : undefined,
        tag ? arrayContains(concepts.tags, [tag]) : undefined,
        kind === "master" || kind === "child" ? eq(concepts.isMaster, kind === "master") : undefined,
        status ? eq(concepts.status, toStatus(status)) : undefined,
      ),
    )
    .orderBy(sort === "name" ? sql`lower(${concepts.title})` : desc(sort === "newest" ? concepts.createdAt : concepts.updatedAt));
}

/** Every tag in use, the most used first. */
export async function listTags(userId: string) {
  const db = await getDb();
  const rows = await db.select({ tags: concepts.tags }).from(concepts).where(eq(concepts.userId, userId));
  const counts = new Map<string, number>();
  for (const tag of rows.flatMap((row) => row.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
}

export type Capture = {
  conceptId: string;
  title: string;
  shortDescription: string;
  detailedNotes: string;
  status: string;
  isMaster: boolean;
  exploreLater: boolean;
  tags: string[];
  sourceUrl: string;
  fromConceptId: string;
  /** What to do when a topic of the same name exists: put it in there, make another, or ask. App versions before 0.5.2 always merge. */
  sameName: "merge" | "new" | "ask";
};

/**
 * Saves a capture. If it adds to a concept that already exists (see `sameName`), the new note goes on its
 * timeline and the source is added. Returns null when there is no title, and only the `duplicate` when it has to ask.
 */
export async function captureConcept(userId: string, input: Capture) {
  const { title, shortDescription, detailedNotes, isMaster, exploreLater } = input;
  if (!title && !isId(input.conceptId)) return null;

  const db = await getDb();
  const known = input.tags.length > 0 ? await listTags(userId) : [];
  const picked = isId(input.conceptId);
  const [match] = await db
    .select()
    .from(concepts)
    .where(
      and(
        eq(concepts.userId, userId),
        picked ? eq(concepts.id, input.conceptId) : sql`lower(${concepts.title}) = lower(${title})`,
      ),
    )
    .orderBy(desc(concepts.updatedAt))
    .limit(1);
  if (!match && !title) return null;
  if (match && !picked && input.sameName === "ask") return { duplicate: { id: match.id, title: match.title } };
  const existing = picked || input.sameName === "merge" ? match : undefined;

  let id: string;
  if (existing) {
    id = existing.id;
    await db
      .update(concepts)
      .set({
        tags: cleanTags([...existing.tags, ...input.tags], [...existing.tags, ...known]),
        // Child is only the default here, so it never turns a Master topic back into a Child.
        isMaster: existing.isMaster || isMaster,
        // Capturing a Rabbit Hole as a normal topic starts it. A topic that has started never goes back.
        exploreLater: existing.exploreLater && exploreLater,
        updatedAt: new Date(),
      })
      .where(eq(concepts.id, existing.id));
  } else {
    const [concept] = await db
      .insert(concepts)
      .values({ userId, title, shortDescription, tags: cleanTags(input.tags, known), status: toStatus(input.status), isMaster, exploreLater })
      .returning({ id: concepts.id });
    id = concept.id;
  }

  const text = existing ? [shortDescription, detailedNotes].filter(Boolean).join("\n\n") : detailedNotes;
  const noteId = text ? await insertNote(userId, id, fromPlainText(text)) : null;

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
  return { duplicate: undefined, id, noteId, title: existing?.title ?? title, existed: Boolean(existing), exploreLater: exploreLater && (existing?.exploreLater ?? true), nextFromId: isMaster ? id : exploringId };
}

async function insertNote(userId: string, conceptId: string, body: string) {
  const db = await getDb();
  const [note] = await db.insert(notes).values({ userId, conceptId, body }).returning({ id: notes.id });
  return note.id;
}

/** `tags` and `detailedNotes` may be left out, which app versions before 0.5.2 rely on: there, `detailedNotes` becomes a timeline entry. */
export type ConceptEdit = { title: string; shortDescription: string; detailedNotes?: string; status: string; isMaster: boolean; tags?: string[] };

/** Changes only what is given. */
export async function editConcept(userId: string, id: string, { title, shortDescription, isMaster, detailedNotes, tags, status }: Partial<ConceptEdit>) {
  if (!isId(id)) return false;
  const db = await getDb();
  const updated = await db
    .update(concepts)
    .set({ title, shortDescription, isMaster, ...(tags && { tags: cleanTags(tags, await listTags(userId)) }), status: status === undefined ? undefined : toStatus(status), updatedAt: new Date() })
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId)))
    .returning({ id: concepts.id });
  if (updated.length > 0 && detailedNotes) await insertNote(userId, id, fromPlainText(detailedNotes));
  return updated.length > 0;
}

/** Adds an entry to a concept's timeline. It may be empty when photos follow. */
export async function addNote(userId: string, conceptId: string, html: string) {
  if (!isId(conceptId)) return null;
  const db = await getDb();
  const [concept] = await db
    .update(concepts)
    .set({ updatedAt: new Date() })
    .where(and(eq(concepts.id, conceptId), eq(concepts.userId, userId)))
    .returning({ id: concepts.id });
  return concept ? { id: await insertNote(userId, conceptId, cleanNote(html)) } : null;
}

export async function editNote(userId: string, id: string, html: string) {
  if (!isId(id)) return false;
  const db = await getDb();
  const updated = await db
    .update(notes)
    .set({ body: cleanNote(html), updatedAt: new Date() })
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .returning({ id: notes.id });
  return updated.length > 0;
}

/** Removes an entry and its photos. */
export async function removeNote(userId: string, id: string) {
  if (!isId(id)) return;
  const db = await getDb();
  await db.delete(notes).where(and(eq(notes.id, id), eq(notes.userId, userId)));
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

  const [linkedSources, images, entries, rows, typeRows] = await Promise.all([
    db
      .select({ id: sources.id, title: sources.title, url: sources.url })
      .from(conceptSources)
      .innerJoin(sources, eq(conceptSources.sourceId, sources.id))
      .where(eq(conceptSources.conceptId, id)),
    db
      .select({ id: conceptImages.id, noteId: conceptImages.noteId })
      .from(conceptImages)
      .where(and(eq(conceptImages.conceptId, id), eq(conceptImages.userId, userId)))
      .orderBy(asc(conceptImages.createdAt)),
    db
      .select({ id: notes.id, body: notes.body, createdAt: notes.createdAt })
      .from(notes)
      .where(and(eq(notes.conceptId, id), eq(notes.userId, userId)))
      .orderBy(desc(notes.createdAt)),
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
      detailedNotes: "", // app versions before 0.5.2 expect it
      tags: concept.tags,
      status: concept.status,
      isMaster: concept.isMaster,
      exploreLater: concept.exploreLater,
    },
    connections: rows.map((r) => {
      const outgoing = r.sourceConceptId === id;
      const otherId = outgoing ? r.targetConceptId : r.sourceConceptId;
      return { id: r.id, outgoing, type: r.relationshipType, explanation: r.explanation, otherId, otherTitle: titles.get(otherId) ?? "" };
    }),
    sources: linkedSources,
    // Newest first.
    timeline: entries.map((entry) => ({ id: entry.id, at: entry.createdAt.toISOString(), html: entry.body, images: images.filter((image) => image.noteId === entry.id).map((image) => image.id) })),
    images: images.map((image) => ({ id: image.id })),
    usedTypes: typeRows.map((t) => t.type),
  };
}

const MAX_IMAGES = 60; // in one concept
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export type ImageError = "not-found" | "image-invalid" | "image-limit";

/** The timeline entry for photos sent without one: the photos just before them, or a new entry. */
async function photoEntry(userId: string, conceptId: string) {
  const db = await getDb();
  const [recent] = await db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.conceptId, conceptId), eq(notes.userId, userId), eq(notes.body, ""), gt(notes.createdAt, new Date(Date.now() - 10 * 60 * 1000))))
    .orderBy(desc(notes.createdAt))
    .limit(1);
  return recent?.id ?? insertNote(userId, conceptId, "");
}

/** Adds a base64 JPEG to a concept's timeline. The phone and the website both shrink photos before sending them. */
export async function addImage(userId: string, conceptId: string, base64: string, noteId = ""): Promise<{ id: string } | { error: ImageError }> {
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

  let entry: string;
  if (noteId) {
    const [note] = isId(noteId) ? await db.select({ id: notes.id }).from(notes).where(and(eq(notes.id, noteId), eq(notes.conceptId, conceptId), eq(notes.userId, userId))) : [];
    if (!note) return { error: "not-found" };
    entry = note.id;
  } else {
    entry = await photoEntry(userId, conceptId);
  }

  // Sent as base64 text, which both database drivers handle the same way.
  const [image] = await db
    .insert(conceptImages)
    .values({ userId, conceptId, noteId: entry, data: sql`decode(${bytes.toString("base64")}, 'base64')` })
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
  const [removed] = await db
    .delete(conceptImages)
    .where(and(eq(conceptImages.id, id), eq(conceptImages.userId, userId)))
    .returning({ noteId: conceptImages.noteId });
  if (!removed?.noteId) return;
  // An entry with nothing left in it goes too.
  const [left] = await db.select({ id: conceptImages.id }).from(conceptImages).where(eq(conceptImages.noteId, removed.noteId)).limit(1);
  if (!left) await db.delete(notes).where(and(eq(notes.id, removed.noteId), eq(notes.body, "")));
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
  const [conceptRows, relationshipRows, imageRows] = await Promise.all([
    db
      .select(summary)
      .from(concepts)
      .where(startedBy(userId)),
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
    db
      .select({ id: conceptImages.id, conceptId: conceptImages.conceptId })
      .from(conceptImages)
      .where(eq(conceptImages.userId, userId))
      .orderBy(conceptImages.createdAt),
  ]);
  const images = Map.groupBy(imageRows, (image) => image.conceptId);
  const shown = new Set(conceptRows.map((c) => c.id));
  return { concepts: conceptRows.map((c) => ({ ...c, images: (images.get(c.id) ?? []).map((image) => image.id) })), relationships: relationshipRows.filter((r) => shown.has(r.source) && shown.has(r.target)) };
}

/** Topics saved to explore later, newest first, each with its link and the topic it came up in. */
export async function getRabbitHoles(userId: string) {
  const db = await getDb();
  const holes = await db
    .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription })
    .from(concepts)
    .where(and(eq(concepts.userId, userId), eq(concepts.exploreLater, true)))
    .orderBy(desc(concepts.createdAt));
  if (holes.length === 0) return [];
  const ids = holes.map((hole) => hole.id);
  const [links, origins] = await Promise.all([
    db
      .select({ id: conceptSources.conceptId, url: sources.url })
      .from(conceptSources)
      .innerJoin(sources, eq(conceptSources.sourceId, sources.id))
      .where(inArray(conceptSources.conceptId, ids)),
    db
      .select({ id: relationships.targetConceptId, title: concepts.title })
      .from(relationships)
      .innerJoin(concepts, eq(relationships.sourceConceptId, concepts.id))
      .where(and(inArray(relationships.targetConceptId, ids), eq(relationships.relationshipType, LED_TO_DISCOVER))),
  ]);
  return holes.map((hole) => ({ ...hole, url: links.find((l) => l.id === hole.id)?.url ?? null, from: origins.find((o) => o.id === hole.id)?.title ?? null }));
}

/** Turns a Rabbit Hole into a Master topic. It counts as new from now, so it is listed first and isn't up for revision at once. */
export async function startExploring(userId: string, id: string) {
  if (!isId(id)) return null;
  const db = await getDb();
  const now = new Date();
  const [topic] = await db
    .update(concepts)
    .set({ exploreLater: false, isMaster: true, createdAt: now, updatedAt: now })
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId), eq(concepts.exploreLater, true)))
    .returning({ title: concepts.title });
  return topic ?? null;
}

type Topic = { id: string; title: string; shortDescription: string; isMaster: boolean; status: ConceptStatus; tags: string[] };
export type Discovery = Topic & { discoveries: Discovery[] };

/** Master topics, newest first, each with the trail of topics it led to. */
export async function getDiscoveries(userId: string): Promise<Discovery[]> {
  const db = await getDb();
  const [topics, links] = await Promise.all([
    db
      .select(summary)
      .from(concepts)
      .where(startedBy(userId))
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
