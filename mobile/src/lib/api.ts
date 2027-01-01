import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export const SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "https://curio-ashen-sigma.vercel.app";

export type ConceptMatch = { id: string; title: string; shortDescription: string; isMaster: boolean };
export type ConceptSummary = ConceptMatch & { status: ConceptStatus; tags: string[] };
/** What is at the top of a topic: an image, or else dots, which are a pattern from the set or the topic's own. */
export type CoverChoice = { image: string | null; dots: string | null };
export type ConceptCard = ConceptSummary & CoverChoice;
export type Discovery = ConceptCard & { discoveries: Discovery[] };
export type RabbitHole = { id: string; title: string; shortDescription: string; status: ConceptStatus; url: string | null; from: string | null } & CoverChoice;
export type Progress = {
  topics: number;
  masters: number;
  connections: number;
  notes: number;
  images: number;
  streak: number; // days in a row
  week: boolean[]; // the last seven days, today last
  since: string; // when the first topic was added
  recent: number; // topics added in the last seven days
  growth: number[]; // how many topics there were, in even steps from the first one until now
};
export type Connection = { id: string; outgoing: boolean; type: string; explanation: string; otherId: string; otherTitle: string };
export type ConceptStatus = "unverified" | "verified" | "proposed" | "personal";
export type ConceptEdit = { title: string; shortDescription: string; tags: string[]; status: ConceptStatus; isMaster: boolean; isPrivate?: boolean };
/** One entry of a topic's timeline: what was written, as HTML, and its images. */
export type Entry = { id: string; at: string; html: string; images: string[] };
export type ConceptDetail = {
  concept: ConceptEdit & CoverChoice & {
    id: string;
    exploreLater?: boolean;
    cover: string | null; // what was chosen for the top: an image, "dots" for its own pattern, "dots:" and a name for one from the set, or nothing for the newest image
    coverOnly: string | null; // an image that is in no note
  };
  connections: Connection[];
  timeline: Entry[]; // newest first
  sources: { id: string; title: string; url: string | null }[];
  usedTypes: string[];
};
/** Someone as others see them. `handle` is empty when they have no profile yet. */
export type Person = { handle: string; name: string; avatar: string | null; color: string | null };
/** Someone you follow. `fresh` is how many topics are new since you last visited. */
export type Planet = Person & { fresh: number };
export type Orbit = { people: Planet[]; latest: { id: string; title: string; at: string; by: Person }[] };
export type Me = {
  email: string;
  handle: string | null;
  name: string;
  bio: string;
  avatar: string | null;
  isPublic: boolean;
  brainColor: string | null;
  likes: number;
  followers: number;
  unseen: number; // what others did since the last look
};
export type PersonCard = Person & { bio: string; topics: number; likes: number };
export type Comment = { id: string; body: string; at: string; by: Person & { isPublic: boolean }; mine: boolean; canDelete: boolean };
/** A topic in someone else's brain. */
export type SharedTopic = {
  concept: ConceptCard;
  person: Person;
  mine: boolean;
  timeline: Entry[];
  connections: Connection[];
  sources: { id: string; title: string; url: string | null }[];
  likes: number;
  liked: boolean;
  savedId: string | null;
  comments: Comment[];
};
/** A note in Synapse. */
export type Post = {
  id: string;
  at: string;
  topic: { title: string; status: ConceptStatus; isMaster: boolean; tags: string[]; dots: string | null; openId: string | null }; // `openId` when the whole topic may be opened
  html: string;
  images: string[];
  by: Person & { isPublic: boolean };
  mine: boolean;
  likes: number;
  liked: boolean;
  comments: number;
  saved: boolean;
};
/** What someone did: a follow has no topic, and only a comment has a `body`. */
export type Activity = { id: string; kind: "like" | "comment" | "save" | "follow"; at: string; isNew: boolean; conceptId: string | null; postId: string | null; title: string | null; body: string | null; by: Person & { isPublic: boolean } };
export type Insights = {
  needed: number; // topics before there are insights
  enough: boolean;
  topics: number;
  tags: { tag: string; count: number }[];
  hubs: { id: string; title: string; links: number }[];
  alone: number;
  strongest: { id: string; title: string; revisions: number }[];
  slipping: { id: string; title: string }[];
};
export type Saved = { id: string; title: string; existed: boolean; noteId: string | null; exploreLater?: boolean; nextFromId: string | null; duplicate?: undefined };
/** Nothing was saved yet: a topic of the same name exists, and it is unclear whether this belongs in it. */
export type SameName = { duplicate: { id: string; title: string } };
export type GraphNode = ConceptSummary & { exploreLater: boolean; isSample?: boolean; images: string[]; x: number; y: number; z: number; width: number; height: number };
export type Graph = {
  brain: { width: number; height: number; color?: string | null }; // centred on 0, 0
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
  "not-found": "This no longer exists, or isn’t shared.",
  name: "Add your name first.",
  handle: "A username has 3 to 20 letters, numbers or _ and some words aren’t allowed.",
  "handle-taken": "Someone already has that username. Try another.",
  "comment-empty": "Write something first.",
  "profile-needed": "Add your name and username first, so others know who it’s from.",
  "too-many": "That’s a lot of comments at once. Try again in a few minutes.",
  "topic-private": "This topic is “Only me”. Turn that off first to post its notes.",
  "too-many-posts": "That’s a lot of notes at once. Try again in an hour.",
  "photo-space": "Your photos have filled the space Curio has for them. Delete some to add more.",
  "too-fast": "That’s a lot at once. Try again in an hour.",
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

/** The photo someone uses as their picture, or null when it is made of dots. */
export const avatarSource = (avatar: string | null) => (avatar?.startsWith("photo:") ? { uri: `${SITE}/api/v1/people/photos/${avatar.slice(6)}`, headers: { Authorization: `Bearer ${token ?? ""}` } } : null);
/** Where to load a saved picture from. Pictures are private, so the request is signed in. */
export const imageSource = (id: string) => ({ uri: `${SITE}/api/v1/images/${id}`, headers: { Authorization: `Bearer ${token ?? ""}` } });

/** Loads a path, and again each time the screen comes back into view. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; text?: string; error?: unknown }>({ path });
  const latest = useRef(0);
  const startedAt = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    startedAt.current = Date.now();
    try {
      const data = await api<T>(path);
      if (request !== latest.current) return;
      // Nothing is drawn again when it is still the same.
      const text = JSON.stringify(data);
      setState((old) => (old.path === path && old.text === text ? (old.error ? { ...old, error: undefined } : old) : { path, data, text }));
    } catch (error) {
      if (request === latest.current) setState((old) => ({ path, ...(old.path === path && { data: old.data, text: old.text }), error }));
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
export type AppInfo = { android: Release | null; googleClientId: string | null; supportUrl?: string | null; sourceUrl?: string | null; contactEmail?: string | null };

/** The newest version of the app, how to offer Google sign-in, and where to support Curio and find its code. */
export async function getAppInfo(): Promise<AppInfo> {
  try {
    return await api<AppInfo>("/app");
  } catch (error) {
    if (error instanceof ApiError && error.code === "offline") throw error;
    return { android: null, googleClientId: null };
  }
}
