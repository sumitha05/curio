"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { addImage, captureConcept, connect, editConcept, editConnection, isId, removeConcept, removeConnection, removeImage, searchTitles } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const isMaster = (form: FormData) => text(form, "kind") === "master";

function refresh() {
  for (const path of ["/concepts", "/discoveries", "/universe"]) revalidatePath(path);
}

export async function searchConcepts(query: string) {
  return searchTitles(await requireUserId(), query);
}

export async function createConcept(form: FormData) {
  const userId = await requireUserId();
  const saved = await captureConcept(userId, {
    conceptId: text(form, "conceptId"),
    title: text(form, "title"),
    shortDescription: text(form, "shortDescription"),
    detailedNotes: text(form, "detailedNotes"),
    status: text(form, "status"),
    isMaster: isMaster(form),
    sourceUrl: text(form, "sourceUrl"),
    fromConceptId: text(form, "fromConceptId"),
  });
  if (!saved) redirect("/capture?error=title");

  refresh();
  const flag = saved.existed ? "added" : "saved";
  if (text(form, "then") === "another") {
    const from = saved.nextFromId ? `&from=${saved.nextFromId}` : "";
    redirect(`/capture?${flag}=${encodeURIComponent(saved.title)}&n=${Date.now()}${from}`, RedirectType.replace);
  }
  redirect(`/concepts/${saved.id}?${flag}=1`, RedirectType.replace);
}

export async function updateConcept(id: string, form: FormData) {
  const userId = await requireUserId();
  const title = text(form, "title");
  if (!title) redirect(`/concepts/${id}?error=title`);
  await editConcept(userId, id, {
    title,
    shortDescription: text(form, "shortDescription"),
    detailedNotes: text(form, "detailedNotes"),
    status: text(form, "status"),
    isMaster: isMaster(form),
  });
  refresh();
  redirect(`/concepts/${id}?saved=1`);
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

export async function uploadImage(conceptId: string, base64: string) {
  const result = await addImage(await requireUserId(), conceptId, String(base64));
  revalidatePath(`/concepts/${conceptId}`);
  return "error" in result ? result.error : null;
}

export async function deleteImage(id: string, conceptId: string) {
  await removeImage(await requireUserId(), id);
  revalidatePath(`/concepts/${conceptId}`);
}
