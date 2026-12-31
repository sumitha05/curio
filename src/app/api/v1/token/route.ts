import { type Body, exchangeCode, fail, str } from "@/lib/mobile";

/** Swaps the code from the browser, plus the app's own verifier, for a token. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  const session = body && typeof body === "object" ? await exchangeCode(str(body, "code"), str(body, "verifier")) : null;
  return session ? Response.json(session, { headers: { "Cache-Control": "no-store" } }) : fail("sign-in-failed", 401);
}
