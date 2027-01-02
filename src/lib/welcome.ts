import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { concepts, users } from "@/db/schema";
import { captureConcept } from "@/lib/concepts";
import { editMe, type ProfileError } from "@/lib/people";

/** Whether to show someone the welcome: they never finished or skipped it, and added nothing of their own yet. */
export async function needsWelcome(userId: string) {
  const db = await getDb();
  const [someone] = await db.select({ id: users.id }).from(users).where(and(eq(users.id, userId), isNull(users.welcomedAt)));
  if (!someone) return false;
  const [own] = await db.select({ id: concepts.id }).from(concepts).where(and(eq(concepts.userId, userId), eq(concepts.isSample, false))).limit(1);
  return !own;
}

/** What someone enters in the welcome: who they are, a topic, and what it led to. */
export type Beginning = { name: string; handle: string; topics: string[] };

/**
 * Keeps what someone entered in the welcome, which is then over. The answer is what is wrong with their name or username.
 * It is entered before signing in, so it can turn out that they had an account: their name stays as it was, and the topics are added.
 */
export async function beginBrain(userId: string, { name, handle, topics }: Beginning): Promise<ProfileError | null> {
  if (await needsWelcome(userId)) {
    const problem = await editMe(userId, { name: name || undefined, handle: handle || undefined });
    if (problem) return problem;
  }
  let from = "";
  for (const title of topics.map((one) => one.trim()).filter(Boolean).slice(0, 2)) {
    const saved = await captureConcept(userId, { conceptId: "", title, shortDescription: "", detailedNotes: "", status: "", isMaster: !from, exploreLater: false, tags: [], sourceUrl: "", fromConceptId: from, sameName: "merge" });
    if (saved && !saved.duplicate) from = saved.id;
  }
  const db = await getDb();
  await db.update(users).set({ welcomedAt: new Date() }).where(and(eq(users.id, userId), isNull(users.welcomedAt)));
  return null;
}
