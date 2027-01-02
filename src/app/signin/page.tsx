import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signInMethods } from "@/auth";
import { Welcome } from "@/components/Welcome";
import { getUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Sign in to Curio" };

/** The last step of the welcome, for who has been here before. */
export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await getUserId()) redirect("/universe");
  const { error } = await searchParams;
  return <Welcome methods={signInMethods.map((method) => method.id)} start="join" problem={error === undefined ? null : error === "AccessDenied" ? "account-refused" : "sign-in-failed"} />;
}
