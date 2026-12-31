import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export const SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "https://curio-ashen-sigma.vercel.app";

export type ConceptMatch = { id: string; title: string; shortDescription: string; isMaster: boolean };
export type ConceptSummary = ConceptMatch & { status: ConceptStatus; tags: string[] };
export type Discovery = ConceptSummary & { discoveries: Discovery[] };
export type RabbitHole = { id: string; title: string; shortDescription: string; url: string | null; from: string | null };
export type Connection = { id: string; outgoing: boolean; type: string; explanation: string; otherId: string; otherTitle: string };
export type ConceptStatus = "unverified" | "verified" | "proposed" | "personal";
export type ConceptEdit = { title: string; shortDescription: string; tags: string[]; status: ConceptStatus; isMaster: boolean };
/** One entry of a topic's timeline: what was written, as HTML, and its images. */
export type Entry = { id: string; at: string; html: string; images: string[] };
export type ConceptDetail = {
  concept: ConceptEdit & { id: string; exploreLater?: boolean };
  connections: Connection[];
  timeline: Entry[]; // newest first
  sources: { id: string; title: string; url: string | null }[];
  usedTypes: string[];
};
export type Saved = { id: string; title: string; existed: boolean; noteId: string | null; exploreLater?: boolean; nextFromId: string | null; duplicate?: undefined };
/** Nothing was saved yet: a topic of the same name exists, and it is unclear whether this belongs in it. */
export type SameName = { duplicate: { id: string; title: string } };
export type GraphNode = ConceptSummary & { images: string[]; x: number; y: number; z: number; width: number; height: number };
export type Graph = {
  brain: { width: number; height: number }; // centred on 0, 0
  concepts: GraphNode[];
  relationships: { id: string; source: string; target: string; type: string; explanation: string }[];
};

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

const MESSAGES: Record<string, string> = {
  offline: "Can’t reach Curio. Check your internet connection and try again.",
  title: "Add a title first.",
  missing: "Pick a concept and a relationship.",
  self: "A concept can’t be connected to itself.",
  duplicate: "That connection already exists.",
  "image-limit": "This topic has all the images it can hold (60).",
  "image-invalid": "That image couldn’t be used. Try a different one.",
  "not-found": "This concept no longer exists.",
};
export const messageFor = (error: unknown) =>
  (error instanceof ApiError && MESSAGES[error.code]) || "Something went wrong. Please try again.";

// The session provider keeps these up to date.
let token: string | null = null;
let onSignedOut = () => {};
export function setApiSession(next: string | null, signedOut: () => void) {
  token = next;
  onSignedOut = signedOut;
}

export async function api<T>(path: string, method: "GET" | "POST" | "PATCH" | "DELETE" = "GET", body?: object): Promise<T> {
  const usedToken = token;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20_000);
  let response: Response;
  try {
    response = await fetch(`${SITE}/api/v1${path}`, {
      method,
      signal: abort.signal,
      headers: {
        ...(usedToken ? { Authorization: `Bearer ${usedToken}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("offline", 0);
  } finally {
    clearTimeout(timer);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && usedToken && usedToken === token) onSignedOut();
    throw new ApiError(data?.error ?? "unknown", response.status);
  }
  return data as T;
}

/** Where to load a saved picture from. Pictures are private, so the request is signed in. */
export const imageSource = (id: string) => ({ uri: `${SITE}/api/v1/images/${id}`, headers: { Authorization: `Bearer ${token ?? ""}` } });

/** Loads a path, and again each time the screen comes back into view. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; error?: unknown }>({ path });
  const latest = useRef(0);
  const startedAt = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    startedAt.current = Date.now();
    try {
      const data = await api<T>(path);
      if (request === latest.current) setState({ path, data });
    } catch (error) {
      if (request === latest.current) setState((old) => ({ path, data: old.path === path ? old.data : undefined, error }));
    }
  }, [path]);

  // Load on opening too: right after sign-in, the first screen isn't told that it is in view.
  useEffect(() => {
    load();
    return () => {
      latest.current++;
    };
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      if (Date.now() - startedAt.current > 1000) load();
    }, [load]),
  );

  const current = state.path === path;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, reload: load };
}

export type Release = { versionCode: number; version: string; notes: string; url: string; size: number };
type AppInfo = { android: Release | null; googleClientId: string | null };

/** The newest version of the app, and how to offer Google sign-in. */
export async function getAppInfo(): Promise<AppInfo> {
  try {
    return await api<AppInfo>("/app");
  } catch (error) {
    if (error instanceof ApiError && error.code === "offline") throw error;
    return { android: null, googleClientId: null };
  }
}
