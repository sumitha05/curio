// Sends one request to Curio. Screens use `api` from lib/api.ts, which also works without internet.

export const SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "https://curio-ashen-sigma.vercel.app";

export type Method = "GET" | "POST" | "PATCH" | "DELETE";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

// The session provider keeps these up to date.
let token: string | null = null;
let onSignedOut = () => {};
export function setApiSession(next: string | null, signedOut: () => void) {
  token = next;
  onSignedOut = signedOut;
}
export const signedIn = () => ({ Authorization: `Bearer ${token ?? ""}` });

/** Fails with "offline" when there is no answer in time. */
export async function send<T>(path: string, method: Method = "GET", body?: object, seconds = 20): Promise<T> {
  const usedToken = token;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), seconds * 1000);
  try {
    const response = await fetch(`${SITE}/api/v1${path}`, {
      method,
      signal: abort.signal,
      headers: { ...(usedToken ? signedIn() : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    let data: { error?: string } | null = null;
    try {
      data = JSON.parse(text);
    } catch {
      // Not from Curio, like the sign-in page of a hotel's Wi-Fi.
      if (response.ok) throw new ApiError("offline", 0);
    }
    if (!response.ok) {
      if (response.status === 401 && usedToken && usedToken === token) onSignedOut();
      throw new ApiError(data?.error ?? "unknown", response.status);
    }
    return data as T;
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError("offline", 0);
  } finally {
    clearTimeout(timer);
  }
}
