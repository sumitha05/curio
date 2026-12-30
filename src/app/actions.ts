"use server";

import { and, asc, eq, ilike, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { CONCEPT_STATUSES, type ConceptStatus, concepts, conceptSources, relationships, sources } from "@/db/schema";
import { LED_TO_DISCOVER } from "@/lib/relationships";
import { requireUserId } from "@/lib/user";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function status(form: FormData): ConceptStatus {
  const value = text(form, "status") as ConceptStatus;
  return CONCEPT_STATUSES.includes(value) ? value : "unverified";
}

function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Concepts whose title contains the query: used by Quick Capture to find topics that already exist. */
export async function searchConcepts(query: string) {
  const userId = await requireUserId();
  const q = query.trim();
  if (q.length < 2) return [];
  const db = await getDb();
  return db
    .select({ id: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, isMaster: concepts.isMaster })
    .from(concepts)
    .where(and(eq(concepts.userId, userId), ilike(concepts.title, `%${q.replace(/[%_\\]/g, "\\$&")}%`)))
    .orderBy(asc(concepts.title))
    .limit(6);
}

/**
 * Saves a capture. If it names a concept that already exists (picked from the suggestions,
 * or typed with the same title), the new note and source are added to that concept instead
 * of creating a duplicate.
 */
export async function createConcept(form: FormData) {
  const userId = await requireUserId();
  const pickedId = text(form, "conceptId");
  const title = text(form, "title");
  if (!title && !UUID.test(pickedId)) redirect("/capture?error=title");

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(concepts)
    .where(
      and(
        eq(concepts.userId, userId),
        UUID.test(pickedId) ? eq(concepts.id, pickedId) : sql`lower(${concepts.title}) = lower(${title})`,
      ),
    )
    .limit(1);

  const shortDescription = text(form, "shortDescription");
  const detailedNotes = text(form, "detailedNotes");
  const isMaster = text(form, "kind") === "master";
  let conceptId: string;
  let savedTitle = title;

  if (existing) {
    conceptId = existing.id;
    savedTitle = existing.title;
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
      .values({ userId, title, shortDescription, detailedNotes, status: status(form), isMaster })
      .returning({ id: concepts.id });
    conceptId = concept.id;
  }

  const url = safeUrl(text(form, "sourceUrl"));
  if (url) {
    const [source] = await db
      .insert(sources)
      .values({ userId, title: new URL(url).hostname, url })
      .returning({ id: sources.id });
    await db.insert(conceptSources).values({ conceptId, sourceId: source.id });
  }

  // "Came up while exploring": link the topic being explored to this one.
  const fromId = text(form, "fromConceptId");
  // A new Master topic starts an exploration, so the next capture begins from it.
  let exploring = isMaster ? `&from=${conceptId}` : "";
  if (UUID.test(fromId) && fromId !== conceptId) {
    const [from] = await db
      .select({ id: concepts.id })
      .from(concepts)
      .where(and(eq(concepts.id, fromId), eq(concepts.userId, userId)));
    if (from) {
      if (!isMaster) exploring = `&from=${from.id}`;
      await db
        .insert(relationships)
        .values({ userId, sourceConceptId: from.id, targetConceptId: conceptId, relationshipType: LED_TO_DISCOVER })
        .onConflictDoNothing();
      revalidatePath("/universe");
    }
  }

  revalidatePath("/concepts");
  revalidatePath("/discoveries");
  const flag = existing ? "added" : "saved";
  if (text(form, "then") === "another") redirect(`/capture?${flag}=${encodeURIComponent(savedTitle)}&n=${Date.now()}${exploring}`);
  redirect(`/concepts/${conceptId}?${flag}=1`);
}

export async function updateConcept(id: string, form: FormData) {
  const userId = await requireUserId();
  const title = text(form, "title");
  if (!title) redirect(`/concepts/${id}?error=title`);

  const db = await getDb();
  await db
    .update(concepts)
    .set({
      title,
      shortDescription: text(form, "shortDescription"),
      detailedNotes: text(form, "detailedNotes"),
      status: status(form),
      isMaster: text(form, "kind") === "master",
      updatedAt: new Date(),
    })
    .where(and(eq(concepts.id, id), eq(concepts.userId, userId)));

  revalidatePath("/concepts");
  revalidatePath("/discoveries");
  redirect(`/concepts/${id}?saved=1`);
}

export async function deleteConcept(id: string) {
  const userId = await requireUserId();
  const db = await getDb();
  await db.delete(concepts).where(and(eq(concepts.id, id), eq(concepts.userId, userId)));
  revalidatePath("/concepts");
  redirect("/concepts");
}


export async function createRelationship(sourceId: string, form: FormData) {
  const userId = await requireUserId();
  const back = `/concepts/${sourceId}`;
  const targetId = text(form, "targetId");
  const relationshipType = text(form, "relationshipType");
  if (!UUID.test(sourceId) || !UUID.test(targetId) || !relationshipType) redirect(`${back}?error=missing#connections`);
  if (targetId === sourceId) redirect(`${back}?error=self#connections`);

  const db = await getDb();
  const owned = await db
    .select({ id: concepts.id })
    .from(concepts)
    .where(and(eq(concepts.userId, userId), inArray(concepts.id, [sourceId, targetId])));
  if (owned.length !== 2) redirect(`${back}?error=missing#connections`);

  const inserted = await db
    .insert(relationships)
    .values({ userId, sourceConceptId: sourceId, targetConceptId: targetId, relationshipType, explanation: text(form, "explanation") })
    .onConflictDoNothing()
    .returning({ id: relationships.id });
  if (inserted.length === 0) redirect(`${back}?error=duplicate#connections`);

  revalidatePath("/universe");
  redirect(`${back}?saved=1#connections`);
}

export async function updateRelationship(id: string, conceptId: string, form: FormData) {
  const userId = await requireUserId();
  const back = `/concepts/${conceptId}`;
  const relationshipType = text(form, "relationshipType");
  if (!UUID.test(id) || !relationshipType) redirect(`${back}?error=missing#connections`);

  const db = await getDb();
  try {
    await db
      .update(relationships)
      .set({ relationshipType, explanation: text(form, "explanation") })
      .where(and(eq(relationships.id, id), eq(relationships.userId, userId)));
  } catch {
    redirect(`${back}?error=duplicate#connections`);
  }
  revalidatePath("/universe");
  redirect(`${back}?saved=1#connections`);
}

export async function deleteRelationship(id: string, conceptId: string) {
  const userId = await requireUserId();
  if (UUID.test(id)) {
    const db = await getDb();
    await db.delete(relationships).where(and(eq(relationships.id, id), eq(relationships.userId, userId)));
  }
  revalidatePath("/universe");
  redirect(`/concepts/${conceptId}?saved=1#connections`);
}
