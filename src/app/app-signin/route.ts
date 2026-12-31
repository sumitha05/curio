import type { NextRequest } from "next/server";
import { signIn, signInMethods } from "@/auth";
import { fail, isChallenge } from "@/lib/mobile";

/** Opened by the phone app in the browser: goes straight to Google or GitHub. */
export async function GET(request: NextRequest) {
  const method = request.nextUrl.searchParams.get("method");
  const challenge = request.nextUrl.searchParams.get("challenge");
  if (!signInMethods.some((m) => m.id === method) || !isChallenge(challenge)) return fail("bad-request", 400);
  await signIn(method!, { redirectTo: `/app-signin/done?challenge=${challenge}` });
}
