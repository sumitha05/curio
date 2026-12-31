import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { APP_REDIRECT, createCode, fail, isChallenge } from "@/lib/mobile";

/** After sign-in: hands a short-lived code back to the phone app. */
export async function GET(request: NextRequest) {
  const challenge = request.nextUrl.searchParams.get("challenge");
  if (!isChallenge(challenge)) return fail("bad-request", 400);
  const email = (await auth())?.user?.email;
  if (!email) return Response.redirect(new URL("/signin", request.nextUrl), 302);
  const code = await createCode(email, challenge);
  return new Response(null, {
    status: 302,
    headers: { Location: `${APP_REDIRECT}?code=${encodeURIComponent(code)}`, "Cache-Control": "no-store" },
  });
}
