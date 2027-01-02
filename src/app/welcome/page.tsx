import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signInMethods } from "@/auth";
import { Welcome } from "@/components/Welcome";
import { getMe } from "@/lib/people";
import { authConfigured, getUserId } from "@/lib/user";
import { needsWelcome } from "@/lib/welcome";

export const metadata: Metadata = { title: "Welcome to Curio" };

/** How a brain starts: who they are, the first things in it, and then signing in. */
export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  const methods = signInMethods.map((method) => method.id);
  const userId = await getUserId();
  if (!userId) return <Welcome methods={methods} start="hello" />;
  // Back from Google or GitHub: what they entered is still in their browser.
  const kept = (await searchParams).kept !== undefined;
  if (!kept && !(await needsWelcome(userId))) redirect("/universe");
  const me = await getMe(userId);
  // Google and GitHub tell a name, which is only filled in here. It is saved when they go on.
  const known = authConfigured ? ((await auth())?.user?.name ?? "") : "";
  return <Welcome methods={methods} start={kept ? "kept" : "you"} name={me.name || known.slice(0, 50)} handle={me.handle ?? ""} tint={me.brainColor} />;
}
