"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { addImage, addNote, captureConcept, type ConceptEdit, connect, editConcept, editConnection, editNote, isId, removeConcept, removeConnection, removeImage, removeNote, searchTitles, startExploring } from "@/lib/concepts";
import { recordRevision } from "@/lib/revision";
import { addSamples, keepSamples as keepAll, removeSamples } from "@/lib/samples";
import { requireUserId } from "@/lib/user";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const tags = (form: FormData) => text(form, "tags").split(",").filter(Boolean);
const isMaster = (form: FormData) => text(form, "kind") === "master";

function refresh() {
  for (const path of ["/concepts", "/discoveries", "/universe"]) revalidatePath(path);
}

export async function searchConcepts(query: string, byTag = false) {
  return searchTitles(await requireUserId(), query, byTag === true);
}

/** Saves a new topic and moves on, or returns why it could not: no title, or one of the same name to ask about. */
export async function createConcept(form: FormData) {
  const userId = await requireUserId();
  const saved = await captureConcept(userId, {
    conceptId: text(form, "conceptId"),
    title: text(form, "title"),
    shortDescription: text(form, "shortDescription"),
    detailedNotes: text(form, "detailedNotes"),
    status: text(form, "status"),
    isMaster: isMaster(form),
    exploreLater: text(form, "kind") === "later",
    tags: tags(form),
    sourceUrl: text(form, "sourceUrl"),
    fromConceptId: text(form, "fromConceptId"),
    // Choosing a type says this is a view of its own.
    sameName: text(form, "sameName") === "new" || !["", "unverified"].includes(text(form, "status")) ? "new" : "ask",
  });
  if (!saved) return { error: "title" };
  if (saved.duplicate) return { duplicate: saved.duplicate };

  refresh();
  const flag = saved.existed ? "added" : "saved";
  if (text(form, "then") === "another") {
    const from = saved.nextFromId ? `&from=${saved.nextFromId}` : "";
    redirect(`/capture?${flag}=${encodeURIComponent(saved.title)}&n=${Date.now()}${from}`, RedirectType.replace);
  }
  if (saved.exploreLater) redirect("/discoveries#rabbit-holes", RedirectType.replace);
  redirect(`/concepts/${saved.id}?${flag}=1`, RedirectType.replace);
}

/** Saves what changed on a topic's page. False when the topic is gone. */
export async function saveConcept(id: string, { title, shortDescription, status, isMaster, tags }: Partial<ConceptEdit>) {
  const saved = await editConcept(await requireUserId(), id, {
    title: title === undefined ? undefined : String(title).trim() || undefined,
    shortDescription: shortDescription === undefined ? undefined : String(shortDescription),
    status: status === undefined ? undefined : String(status),
    isMaster: isMaster === undefined ? undefined : isMaster === true,
    tags: Array.isArray(tags) ? tags.map(String) : undefined,
  });
  refresh();
  return saved;
}

/** Puts the examples in an empty brain. */
export async function showSamples() {
  await addSamples(await requireUserId());
  refresh();
}

export async function keepSamples() {
  await keepAll(await requireUserId());
  refresh();
}

export async function clearSamples() {
  await removeSamples(await requireUserId());
  refresh();
}

/** Turns a Rabbit Hole into a Master topic. The page it was pressed on shows the change. */
export async function startConcept(id: string) {
  await startExploring(await requireUserId(), id);
  refresh();
  revalidatePath(`/concepts/${id}`);
}

export async function reviseConcept(id: string, form: FormData) {
  const done = await recordRevision(await requireUserId(), id, text(form, "remembered") === "yes");
  refresh();
  redirect(done ? `/discoveries?revised=${encodeURIComponent(done.title)}&days=${done.days}` : "/discoveries");
}

export async function deleteConcept(id: string) {
  await removeConcept(await requireUserId(), id);
  refresh();
  redirect("/concepts");
}

export async function createRelationship(sourceId: string, form: FormData) {
  const userId = await requireUserId();
  if (!isId(sourceId)) redirect("/concepts");
  const error = await connect(userId, sourceId, {
    targetId: text(form, "targetId"),
    relationshipType: text(form, "relationshipType"),
    explanation: text(form, "explanation"),
  });
  refresh();
  redirect(`/concepts/${sourceId}?${error ? `error=${error}` : "saved=1"}#connections`);
}

export async function updateRelationship(id: string, conceptId: string, form: FormData) {
  const userId = await requireUserId();
  const error = await editConnection(userId, id, {
    relationshipType: text(form, "relationshipType"),
    explanation: text(form, "explanation"),
  });
  refresh();
  redirect(`/concepts/${conceptId}?${error ? `error=${error}` : "saved=1"}#connections`);
}

export async function deleteRelationship(id: string, conceptId: string) {
  await removeConnection(await requireUserId(), id);
  refresh();
  redirect(`/concepts/${conceptId}?saved=1#connections`);
}

/** Adds a note to a topic's timeline, or changes one. Returns its id, or null when it is gone. */
export async function saveNote(conceptId: string, id: string | null, html: string) {
  const userId = await requireUserId();
  const saved = id ? (await editNote(userId, id, String(html))) && id : (await addNote(userId, conceptId, String(html)))?.id;
  revalidatePath(`/concepts/${conceptId}`);
  return saved || null;
}

export async function deleteNote(id: string, conceptId: string) {
  await removeNote(await requireUserId(), id);
  revalidatePath(`/concepts/${conceptId}`);
}

export async function uploadImage(conceptId: string, base64: string, noteId: string) {
  const result = await addImage(await requireUserId(), conceptId, String(base64), String(noteId));
  revalidatePath(`/concepts/${conceptId}`);
  return "error" in result ? result.error : null;
}

export async function deleteImage(id: string, conceptId: string) {
  await removeImage(await requireUserId(), id);
  revalidatePath(`/concepts/${conceptId}`);
}
