import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth, signInMethods } from "@/auth";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export const authConfigured = Boolean(process.env.AUTH_SECRET && signInMethods.length > 0);

/** The id for an email, creating the account on first sign-in. */
export async function userIdForEmail(email: string): Promise<string> {
  const db = await getDb();
  const [user] = await db
    .insert(users)
    .values({ email })
    .onConflictDoUpdate({ target: users.email, set: { email } })
    .returning({ id: users.id });
  return user.id;
}

/** The signed-in user's id, or null. In local development without sign-in set up, a dev user is used. */
export const getUserId = cache(async (): Promise<string | null> => {
  await connection(); // always per request, never prerendered
  let email: string | null = null;
  if (authConfigured) {
    email = (await auth())?.user?.email?.toLowerCase() ?? null;
  } else if (process.env.NODE_ENV !== "production") {
    email = "dev@curio.local";
  }
  return email ? userIdForEmail(email) : null;
});

export async function requireUserId(): Promise<string> {
  const id = await getUserId();
  if (!id) redirect("/signin");
  return id;
}
