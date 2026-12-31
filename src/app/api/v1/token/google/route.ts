import { type Body, exchangeGoogleToken, fail, str } from "@/lib/mobile";

/** Swaps the identity token from Google's sign-in screen in the app for a Curio token. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  const session = body && typeof body === "object" ? await exchangeGoogleToken(str(body, "idToken")) : null;
  return session ? Response.json(session, { headers: { "Cache-Control": "no-store" } }) : fail("sign-in-failed", 401);
}
