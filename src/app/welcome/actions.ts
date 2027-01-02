"use server";

import { redirect } from "next/navigation";
import { signIn, signInMethods } from "@/auth";
import { LimitError } from "@/lib/limits";
import { checkHandle } from "@/lib/people";
import { getUserId, requireUserId } from "@/lib/user";
import { beginBrain, type Beginning } from "@/lib/welcome";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** What is wrong with a username, or null when they can have it. It is also asked before signing in. */
export async function checkUsername(handle: string) {
  return checkHandle(await getUserId(), text(handle));
}

/** Goes to Google or GitHub. `kept` is for who entered something first: it waits in their browser until they are back. */
export async function join(method: string, kept: boolean) {
  if (!signInMethods.some((one) => one.id === method)) return;
  await signIn(method, { redirectTo: kept ? "/welcome?kept=1" : "/universe" });
}

/** Keeps what was entered, and opens the brain. Otherwise it answers with what is wrong. */
export async function keep({ name, handle, topics }: Beginning) {
  const userId = await requireUserId();
  try {
    const problem = await beginBrain(userId, { name: text(name), handle: text(handle), topics: Array.isArray(topics) ? topics.map(text) : [] });
    if (problem) return problem;
  } catch (error) {
    if (error instanceof LimitError) return error.code;
    throw error;
  }
  redirect("/universe");
}
