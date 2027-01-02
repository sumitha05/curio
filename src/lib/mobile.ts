import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { decode, encode } from "next-auth/jwt";
import { isAllowed } from "@/auth";
import { LimitError } from "@/lib/limits";
import { authConfigured, getUserId, userIdForEmail } from "@/lib/user";
import { needsWelcome } from "@/lib/welcome";

// How the phone app signs in. Google does not allow its sign-in inside an app, so:
//  1. The app makes a random verifier, keeps it, and opens /app-signin with its hash in the browser.
//  2. After sign-in, the browser hands a short-lived code back to the app (curio://).
//  3. The app swaps the code and its verifier for a token. A stolen code is useless without the verifier.

export const APP_REDIRECT = "curio://signed-in";
const CODE = { salt: "curio-app-code", maxAge: 2 * 60 };
const TOKEN = { salt: "curio-app-token", maxAge: 180 * 24 * 60 * 60 };

const secret = () => process.env.AUTH_SECRET ?? "";

export const isChallenge = (value: string | null): value is string => /^[A-Za-z0-9_-]{43}$/.test(value ?? "");

export function createCode(email: string, challenge: string) {
  return encode({ ...CODE, secret: secret(), token: { email: email.toLowerCase(), challenge } });
}

async function read(token: string, salt: string) {
  try {
    return await decode({ token, salt, secret: secret() });
  } catch {
    return null; // expired, altered, or made for something else
  }
}

export async function exchangeCode(code: string, verifier: string) {
  const payload = await read(code, CODE.salt);
  if (!payload?.email || typeof payload.challenge !== "string") return null;
  const expected = Buffer.from(payload.challenge);
  const actual = Buffer.from(createHash("sha256").update(verifier).digest("base64url"));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return createSession(payload.email);
}

async function createSession(email: string) {
  if (!isAllowed(email)) return null;
  const userId = await userIdForEmail(email); // so the account is ready before the app asks for several things at once
  return { email, welcome: await needsWelcome(userId), token: await encode({ ...TOKEN, secret: secret(), token: { email } }) };
}

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** Checks that Google issued this identity token, for this app, to someone whose email it has confirmed. */
export async function exchangeGoogleToken(idToken: string, keys: JWTVerifyGetKey = googleKeys) {
  const audience = process.env.AUTH_GOOGLE_ID;
  if (!idToken || !audience) return null;
  try {
    const { payload } = await jwtVerify(idToken, keys, { audience, issuer: ["https://accounts.google.com", "accounts.google.com"], algorithms: ["RS256"], requiredClaims: ["exp"] });
    if (payload.email_verified !== true || typeof payload.email !== "string") return null;
    return await createSession(payload.email.toLowerCase());
  } catch {
    return null;
  }
}

/** Who asks, or null when they aren’t signed in. */
export async function apiUserId(request: Request): Promise<string | null> {
  // Local development without sign-in set up uses the same dev user as the website.
  if (!authConfigured) return getUserId();
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const email = token ? (await read(token, TOKEN.salt))?.email : null;
  // Checked on every request, so removing someone from ALLOWED_EMAILS also signs out their phone.
  return email && isAllowed(email) ? userIdForEmail(email) : null;
}

export type Body = Record<string, unknown>;
export const str = (body: Body, key: string) => (typeof body[key] === "string" ? body[key].trim() : "");
export const list = (body: Body, key: string) => (Array.isArray(body[key]) ? body[key].filter((item): item is string => typeof item === "string") : undefined);
export const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Wraps an API handler: signs the user in, reads the JSON body, and never caches the answer. */
export async function api(request: Request, handler: (userId: string, body: Body) => Promise<Response>) {
  const userId = await apiUserId(request);
  if (!userId) return fail("signed-out", 401);
  let body: Body = {};
  if (request.method === "POST" || request.method === "PATCH") {
    const parsed: unknown = await request.json().catch(() => null);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("bad-request", 400);
    body = parsed as Body;
  }
  const response = await handler(userId, body).catch((error) => {
    if (error instanceof LimitError) return fail(error.code, 429);
    throw error;
  });
  if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", "private, no-store");
  return response;
}
