import { randomUUID } from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";
import { Alert, AppState } from "react-native";
import type { Graph } from "./api";
import { answer, apply, canWait, type Change, type Library, sameName } from "./library";
import { ApiError, type Method, send } from "./request";

// Curio without internet. The phone keeps a copy of your topics to read, and a list of what you added or changed that
// still has to be sent, which goes in order once there is internet again. Everything new gets its id here, so the server
// adds it once even when it is sent twice.

/** One thing to send. A photo itself is in a file of its own. `title` is the topic's name, to save the words if that topic is gone by then. `again` is for a photo that got a new note. */
type Waiting = Change & { photo?: string; title?: string; again?: boolean };
/** `news` counts up when screens should load again. */
type State = { offline: boolean; waiting: number; news: number };

const TRY_EVERY = 5_000;
const AFTER_A_PROBLEM = 60_000;
const COPY_EVERY = 10 * 60_000;
const PATIENCE = 8; // seconds to wait for an answer when there is one on the phone

// What to keep the last answer of, besides the topics.
const KEPT = /^\/(universe|me|orbit|progress|insights|recaps|revision)([/?]|$)/;

let owner: string | null = null; // whose things these are, or nobody while signed out
let visit = 0; // goes up when someone signs in or out, so an answer for the last person is dropped
let library: Library | null = null;
let answers: Record<string, unknown> = {};
let waiting: Waiting[] = [];
let sending: Waiting | null = null;
let changes = 0;
let copiedAt = 0;
let restUntil = 0;

let state: State = { offline: false, waiting: 0, news: 0 };
const listeners = new Set<() => void>();
function tell(change: Partial<State>) {
  const next = { ...state, ...change };
  if (next.offline === state.offline && next.waiting === state.waiting && next.news === state.news) return;
  state = next;
  for (const listener of listeners) listener();
  watch();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useOffline = () => useSyncExternalStore(subscribe, () => state);

// ---- On the phone

const folder = () => new Directory(Paths.document, "offline");
function load<T>(name: string, otherwise: T): T {
  try {
    const file = new File(folder(), `${name}.json`);
    return file.exists ? (JSON.parse(file.textSync()) as T) : otherwise;
  } catch {
    return otherwise;
  }
}
/** Writes beside the old file first, so closing the app halfway never leaves half a file. */
function store(name: string, value: unknown) {
  const next = new File(folder(), `${name}.new`);
  if (!next.exists) next.create({ intermediates: true });
  next.writeSync(JSON.stringify(value));
  next.moveSync(new File(folder(), `${name}.json`), { overwrite: true });
}
const photoFile = (id: string) => new File(folder(), `${id}.jpg`);

const due = new Map<string, ReturnType<typeof setTimeout>>();
/** For what can be loaded again: written a moment later, and no harm is done when it isn't. */
function storeSoon(name: "library" | "answers") {
  clearTimeout(due.get(name));
  const mine = visit;
  due.set(name, setTimeout(() => {
    try {
      if (mine === visit) store(name, name === "library" ? library : answers);
    } catch {
      // The phone is full: the copy from before stays.
    }
  }, 1000));
}
function keepWaiting() {
  store("waiting", waiting);
  tell({ waiting: waiting.length });
}

/** Where a photo that wasn't sent yet is. */
export function unsentPhoto(id: string) {
  return waiting.some((one) => one.photo === id) ? photoFile(id).uri : null;
}

export function openOffline(email: string) {
  visit++;
  if (load<string | null>("owner", null) !== email) {
    wipe();
    try {
      store("owner", email);
    } catch {
      // Without room on the phone, Curio only works online.
    }
  }
  owner = email;
  library = load<Library | null>("library", null);
  answers = load("answers", {});
  waiting = load<Waiting[]>("waiting", []);
  catchUp(); // the copy may be from just before these
  copiedAt = 0;
  restUntil = 0;
  tell({ waiting: waiting.length, offline: false });
  setTimeout(() => (waiting.length > 0 ? flush() : copy()), 1500); // after the first screen
}

/** Stops, but leaves everything for when the same person signs in again. */
export function closeOffline() {
  visit++;
  owner = null;
  library = null;
  answers = {};
  waiting = [];
  tell({ waiting: 0, offline: false });
}

/** Removes everything from the phone. */
export function forgetOffline() {
  closeOffline();
  wipe();
}
function wipe() {
  try {
    if (folder().exists) folder().delete();
  } catch {
    // Nothing to remove.
  }
}

// ---- Asking and changing

const isOffline = (error: unknown) => error instanceof ApiError && error.code === "offline";

/** What the phone knows. `own` leaves out everything but the topics. */
function known(path: string, own = false) {
  if (!owner) return undefined;
  return (library && answer(library, path, answers["/universe"] as Graph | undefined)) ?? (own ? undefined : answers[path]);
}

export async function read(path: string): Promise<unknown> {
  const mine = visit;
  // What is still waiting isn't in the server's answer yet.
  const here = state.offline ? known(path) : state.waiting > 0 ? known(path, true) : undefined;
  if (here !== undefined) return here;
  try {
    const data = await send(path, "GET", undefined, owner && known(path) !== undefined ? PATIENCE : undefined);
    if (mine === visit && owner) {
      if (KEPT.test(path)) {
        answers[path] = data;
        storeSoon("answers");
      }
      back();
    }
    return data;
  } catch (error) {
    if (!isOffline(error) || mine !== visit || !owner) throw error;
    tell({ offline: true });
    const kept = known(path);
    if (kept === undefined) throw error;
    return kept;
  }
}

export async function write(path: string, method: Exclude<Method, "GET">, body?: object): Promise<unknown> {
  const mine = visit;
  if (!owner || !canWait(method, path)) {
    try {
      const data = await send(path, method, body);
      if (mine === visit && owner) copySoon();
      return data;
    } catch (error) {
      if (isOffline(error) && mine === visit && owner) tell({ offline: true });
      throw error;
    }
  }
  const change = prepared({ method, path, body: { ...body } });
  // In order: after what is already waiting.
  if (!state.offline && waiting.length === 0) {
    try {
      const data = await send(path, method, method === "DELETE" ? undefined : change.body);
      if (mine === visit && !(data as { duplicate?: object }).duplicate) applied(change);
      return data;
    } catch (error) {
      if (!isOffline(error) || mine !== visit) throw error;
      tell({ offline: true });
    }
  }
  return wait(change);
}

/** Gives what is new its ids. */
function prepared(change: Change): Change {
  const at = new Date().toISOString();
  const { path, method, body } = change;
  if (method !== "POST" || /\/(start|cover)$/.test(path)) return change;
  if (path === "/concepts") return { ...change, body: { ...body, newId: body.conceptId ? "" : randomUUID(), noteId: randomUUID(), at } };
  return { ...change, body: { ...body, id: randomUUID(), ...(path.endsWith("/notes") && { at }) } };
}

function applied(change: Change) {
  changes++;
  if (!library) return {};
  const answered = apply(library, change);
  storeSoon("library");
  return answered;
}

/** Puts what is waiting into the copy, each a moment after the one before, so lists keep their order. */
function catchUp() {
  const start = Date.now() - waiting.length;
  waiting.forEach((one, i) => library && apply(library, one, new Date(start + i).toISOString()));
}

/** Keeps a change on the phone until it can be sent. Fails when the phone has no room for it, so nobody thinks it is saved. */
function wait(change: Change): unknown {
  const { method, path, body } = change;
  const id = path.split("/")[2];
  if (path === "/concepts" && !body.conceptId && body.sameName === "ask" && library) {
    const duplicate = sameName(library, String(body.title));
    if (duplicate) return { duplicate };
  }
  const title = library?.topics.find((topic) => topic.id === id || topic.id === body.conceptId || (path.startsWith("/notes/") && topic.notes.some((note) => note.id === id)))?.title;
  const added: Waiting[] = [];
  if (path.endsWith("/images")) {
    // Without a note yet, photos go together in one of their own.
    if (!body.cover && !body.noteId) {
      const last = waiting.findLast((one) => one.path === `/concepts/${id}/notes` && one.body.html === "" && Date.parse(String(one.body.at)) > Date.now() - 10 * 60_000);
      const note = last ?? prepared({ method: "POST", path: `/concepts/${id}/notes`, body: { html: "" } });
      if (!last) added.push({ ...note, title });
      body.noteId = note.body.id;
    }
    const { base64, ...rest } = body;
    const file = photoFile(String(body.id));
    if (!file.exists) file.create({ intermediates: true });
    file.writeSync(String(base64), { encoding: "base64" });
    added.push({ method, path, body: rest, photo: String(body.id), title });
  } else {
    added.push({ method, path, body, title });
  }

  const before = waiting;
  const last = waiting.at(-1);
  // Typing saves every moment, so those become one change.
  const joins = method === "PATCH" && last?.method === "PATCH" && last.path === path && last !== sending;
  waiting = joins ? [...waiting.slice(0, -1), { ...last, body: { ...last.body, ...body } }] : [...waiting, ...added];
  try {
    keepWaiting();
  } catch (error) {
    waiting = before;
    throw error;
  }
  let answered: unknown;
  for (const one of added) answered = applied(one);
  if (!state.offline) flush();
  return library ? answered : { ok: true, ...fallback(change) };
}

/** What to answer about something new when there is no copy of the topics yet. */
function fallback({ path, body }: Change) {
  if (path !== "/concepts") return { id: body.id };
  const id = body.conceptId || body.newId;
  return { id, title: body.title, noteId: body.conceptId && body.shortDescription ? body.noteId : null, existed: !!body.conceptId, exploreLater: body.exploreLater, nextFromId: body.isMaster ? id : body.fromConceptId || null };
}

// ---- Sending

let flushing: Promise<void> | null = null;
function flush() {
  if (Date.now() < restUntil) return Promise.resolve();
  return (flushing ??= sendAll()
    .catch(() => {
      restUntil = Date.now() + AFTER_A_PROBLEM; // the phone is full, for example
    })
    .finally(() => {
      flushing = null;
      sending = null;
    }));
}

async function sendAll() {
  const mine = visit;
  if (library) library.version = ""; // afterwards the server's copy counts, whatever became of these
  while (waiting.length > 0) {
    const one = waiting[0];
    sending = one;
    let next: Waiting[] = []; // what to send in its place
    try {
      const body = one.photo ? { ...one.body, base64: await photoFile(one.photo).base64() } : one.body;
      const data = await send<{ duplicate?: object }>(one.path, one.method, one.method === "DELETE" ? undefined : body, one.photo ? 60 : undefined);
      // A topic of the same name was made somewhere else in the meantime. Nobody is asked now, so both stay.
      if (data.duplicate) next = [{ ...one, body: { ...one.body, sameName: "new" } }];
    } catch (error) {
      if (mine !== visit) return;
      if (isOffline(error)) return tell({ offline: true });
      if (!(error instanceof ApiError)) {
        if (!one.photo) throw error; // the photo's file is gone, so there is nothing to send
      } else if (error.status === 401) {
        return;
      } else if (error.status === 429 || error.status >= 500) {
        restUntil = Date.now() + AFTER_A_PROBLEM;
        return;
      } else {
        next = rescued(one, error);
      }
    }
    if (mine !== visit) return;
    waiting = [...next, ...waiting.slice(1)];
    keepWaiting();
    if (one.photo && !next.some((other) => other.photo === one.photo)) {
      try {
        photoFile(one.photo).delete();
      } catch {
        // Already gone.
      }
    }
  }
  if (mine !== visit) return;
  await copy();
  if (mine === visit) tell({ offline: false, news: state.news + 1 });
}

/** The server can't take it. When its topic or note was deleted somewhere else, what was written is saved as new. */
function rescued(one: Waiting, error: ApiError): Waiting[] {
  const [, kind, id, part] = one.path.split("/");
  const title = one.title || "Unsorted notes";
  if (error.status === 404 && one.method === "PATCH" && kind === "notes") {
    const topic = library?.topics.find((other) => other.notes.some((note) => note.id === id));
    if (topic) return [{ ...prepared({ method: "POST", path: `/concepts/${topic.id}/notes`, body: one.body }), title: topic.title }];
  }
  // First as if only the note is gone. When the topic is too, that note is what gets saved as new.
  if (error.status === 404 && part === "images" && !one.body.cover && !one.again) {
    const note = prepared({ method: "POST", path: `/concepts/${id}/notes`, body: { html: "" } });
    return [{ ...note, title }, { ...one, again: true, body: { ...one.body, noteId: note.body.id } }];
  }
  if (error.status === 404 && (part === "notes" || one.body.conceptId)) {
    const capture = prepared({ method: "POST", path: "/concepts", body: { title, sameName: "new", ...(one.body.conceptId ? { ...one.body, title, conceptId: "" } : {}) } });
    const old = String(one.body.conceptId || id);
    const to = String(capture.body.newId);
    const moved = (other: Waiting): Waiting => ({ ...other, path: other.path.replace(`/concepts/${old}`, `/concepts/${to}`), body: { ...other.body, ...(other.body.conceptId === old && { conceptId: to }), ...(other.body.fromConceptId === old && { fromConceptId: to }) } });
    waiting = [waiting[0], ...waiting.slice(1).map(moved)];
    return [{ ...capture, title }, ...(part ? [moved(one)] : [])];
  }
  if (one.photo) Alert.alert(`An image for “${title}” couldn’t be added`, error.code === "photo-space" ? "Your photos have filled the space Curio has for them." : error.code === "image-limit" ? "That topic has all the images it can hold." : "Try adding it again.");
  return [];
}

/** Gets the newest copy of all topics, with what is still waiting put into it. */
async function copy() {
  const mine = visit;
  const before = changes;
  if (!owner) return;
  try {
    const next = await send<Partial<Library> & { version: string }>(`/library${library?.version ? `?have=${library.version}` : ""}`);
    if (mine !== visit) return;
    copiedAt = Date.now();
    if (!next.topics) return;
    if (changes !== before) return copySoon(); // something changed while it loaded
    library = next as Library;
    catchUp();
    storeSoon("library");
  } catch {
    // The copy from before is still good.
  }
}
let copyTimer: ReturnType<typeof setTimeout> | undefined;
function copySoon() {
  clearTimeout(copyTimer);
  copyTimer = setTimeout(copy, 4000);
}

/** There is internet again. */
function back() {
  if (!state.offline) return;
  tell({ offline: false });
  if (waiting.length > 0) return void flush();
  tell({ news: state.news + 1 });
  copySoon();
}

/** While something is waiting or there is no internet, looks every few seconds whether that changed. */
async function look() {
  if (!owner || flushing || AppState.currentState !== "active") return;
  const mine = visit;
  if (state.offline) {
    try {
      await send("/app", "GET", undefined, PATIENCE);
    } catch (error) {
      if (isOffline(error)) return;
    }
    if (mine === visit) back();
  } else if (waiting.length > 0) flush();
}
let watching: ReturnType<typeof setInterval> | undefined;
function watch() {
  const needed = owner !== null && (state.offline || state.waiting > 0);
  if (needed && !watching) watching = setInterval(look, TRY_EVERY);
  if (!needed) {
    clearInterval(watching);
    watching = undefined;
  }
}
AppState.addEventListener("change", (now) => {
  if (now !== "active" || !owner) return;
  if (state.offline || waiting.length > 0) look();
  else if (Date.now() - copiedAt > COPY_EVERY) copy();
});
