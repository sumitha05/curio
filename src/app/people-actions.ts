"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { addImage, chooseCover, editConcept } from "@/lib/concepts";
import { LimitError } from "@/lib/limits";
import { addComment, deleteMe, editMe, type ProfileEdit, removeComment, report, saveTopic, sawActivity, setBlocked, setFollowing, setLiked, setProfilePhoto } from "@/lib/people";
import { recordRevision } from "@/lib/revision";
import { authConfigured, requireUserId } from "@/lib/user";

// Profiles, sharing and everything people do with each other's brains. Each action answers with what went wrong (see lib/messages.ts), or null.

async function act(work: (userId: string) => Promise<string | null>) {
  const userId = await requireUserId();
  try {
    return await work(userId);
  } catch (error) {
    if (error instanceof LimitError) return error.code;
    throw error;
  } finally {
    revalidatePath("/", "layout");
  }
}
const found = (ok: boolean) => (ok ? null : "not-found");
const text = (value: unknown) => (typeof value === "string" ? value : undefined);

/** Changes your profile. Only what is given changes, and a photo takes the place of the dots. */
export async function saveProfile(edit: ProfileEdit, photo?: string) {
  return act(async (userId) => {
    if (photo !== undefined && !(await setProfilePhoto(userId, String(photo)))) return "image-invalid";
    return editMe(userId, { name: text(edit.name), handle: text(edit.handle)?.trim(), bio: text(edit.bio), avatar: text(edit.avatar), brainColor: text(edit.brainColor), isPublic: edit.isPublic === undefined ? undefined : edit.isPublic === true });
  });
}

export async function deleteAccount(): Promise<null> {
  await deleteMe(await requireUserId());
  // Without signing out too, the next page would make the account again.
  if (authConfigured) await signOut({ redirectTo: "/" });
  redirect("/");
}

export async function follow(handle: string, on: boolean) {
  return act(async (userId) => found(await setFollowing(userId, String(handle), on === true)));
}

export async function block(handle: string, on: boolean) {
  return act(async (userId) => found(await setBlocked(userId, String(handle), on === true)));
}

export async function like(id: string, on: boolean) {
  return act(async (userId) => found(await setLiked(userId, String(id), on === true)));
}

/** Puts someone's topic in your Rabbit Holes. */
export async function save(id: string): Promise<{ existed: boolean } | { error: string }> {
  let saved: { existed: boolean } | null = null;
  const error = await act(async (userId) => {
    saved = await saveTopic(userId, String(id));
    return found(saved !== null);
  });
  return saved ?? { error: error ?? "not-found" };
}

export async function comment(id: string, body: string) {
  return act((userId) => addComment(userId, String(id), String(body)));
}

export async function deleteComment(id: string) {
  return act(async (userId) => {
    await removeComment(userId, String(id));
    return null;
  });
}

export async function sendReport(kind: string, target: string, reason: string) {
  return act(async (userId) => found(await report(userId, String(kind), String(target), String(reason))));
}

/** The notifications were seen. The page keeps showing which ones were new. */
export async function seeActivity() {
  await sawActivity(await requireUserId());
}

export async function setOnlyMe(id: string, isPrivate: boolean) {
  return act(async (userId) => found(await editConcept(userId, String(id), { isPrivate: isPrivate === true })));
}

export async function setCover(id: string, cover: string) {
  return act(async (userId) => found(await chooseCover(userId, String(id), String(cover))));
}

/** Uses a new photo at the top of a topic, without adding it to the notes. */
export async function uploadCover(id: string, base64: string) {
  return act(async (userId) => {
    const added = await addImage(userId, String(id), String(base64), "", true);
    return "error" in added ? added.error : null;
  });
}

/** Notes how going back over a topic went. Returns in how many days it comes back, or null when it is gone. */
export async function answerRevision(id: string, remembered: boolean) {
  const done = await recordRevision(await requireUserId(), String(id), remembered === true);
  revalidatePath("/", "layout");
  return done?.days ?? null;
}
