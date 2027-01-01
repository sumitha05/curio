import type { ConceptCard, ConceptDetail, ConceptStatus, ConceptSummary, CoverChoice, Discovery, Graph, GraphNode, RabbitHole, Saved } from "./api";
import { cleanTags, findable } from "./tags";

// All of someone's topics, kept on the phone. It gives the same answers as the server (src/lib/concepts.ts) when there
// is no internet, and takes the same changes. Nothing here touches the phone or the network.

type Topic = ConceptSummary & {
  exploreLater: boolean;
  isPrivate: boolean;
  isSample: boolean;
  cover: string | null;
  createdAt: string;
  updatedAt: string;
  savedFrom: string | null;
  notes: { id: string; at: string; html: string }[]; // newest first
  images: { id: string; noteId: string | null }[]; // oldest first
  sources: { id: string; title: string; url: string | null }[];
};
type Link = { id: string; source: string; target: string; type: string; explanation: string };
export type Library = { version: string; topics: Topic[]; relationships: Link[] };

/** A change as it is sent to the server. */
export type Change = { method: "POST" | "PATCH" | "DELETE"; path: string; body: Record<string, unknown> };

const LED_TO = "Led me to discover";

function coverOf({ cover, images }: Topic): CoverChoice {
  if (cover?.startsWith("dots")) return { image: null, dots: cover.slice(5) || null };
  return { image: (images.find((image) => image.id === cover) ?? images.findLast((image) => image.noteId))?.id ?? null, dots: null };
}
const summary = ({ id, title, shortDescription, isMaster, status, tags }: Topic): ConceptSummary => ({ id, title, shortDescription, isMaster, status, tags });
const card = (topic: Topic): ConceptCard => ({ ...summary(topic), ...coverOf(topic) });
const byName = (a: Topic, b: Topic) => a.title.toLowerCase().localeCompare(b.title.toLowerCase());

export function sameName({ topics }: Library, title: string) {
  const name = title.trim().toLowerCase();
  const found = topics.filter((topic) => topic.title.toLowerCase() === name).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  return found && { id: found.id, title: found.title };
}

function tagsOf({ topics }: Library) {
  const counts = new Map<string, number>();
  for (const tag of topics.flatMap((topic) => topic.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
}

function list({ topics }: Library, options: URLSearchParams) {
  const q = (options.get("q") ?? "").trim();
  const [tag, kind, status, sort] = ["tag", "kind", "status", "sort"].map((key) => options.get(key));
  const words = q.toLowerCase();
  const found = topics.filter(
    (topic) =>
      (tag || q.startsWith("#") || !topic.exploreLater) &&
      (!q || findable(topic, q) || (!q.startsWith("#") && (topic.shortDescription.toLowerCase().includes(words) || topic.notes.some((note) => note.html.replace(/<[^>]*>/g, " ").toLowerCase().includes(words))))) &&
      (!tag || topic.tags.includes(tag)) &&
      (!kind || topic.isMaster === (kind === "master")) &&
      (!status || topic.status === status),
  );
  const when = sort === "newest" ? "createdAt" : "updatedAt";
  return found.sort(sort === "name" ? byName : (a, b) => b[when].localeCompare(a[when])).map(card);
}

function search({ topics }: Library, options: URLSearchParams) {
  const q = (options.get("q") ?? "").trim();
  if (q.length < 2) return [];
  const fits = (topic: Topic) => (options.has("tags") ? findable(topic, q) : topic.title.toLowerCase().includes(q.toLowerCase()));
  return topics.filter((topic) => !topic.exploreLater && fits(topic)).sort(byName).slice(0, 6).map(summary);
}

function detail({ topics, relationships }: Library, id: string): ConceptDetail | undefined {
  const topic = topics.find((one) => one.id === id);
  if (!topic) return undefined;
  const titles = new Map(topics.map((one) => [one.id, one.title]));
  const { images, cover, exploreLater, isPrivate } = topic;
  const chosen = cover && (cover.startsWith("dots") || images.some((image) => image.id === cover)) ? cover : null;
  return {
    concept: { ...card(topic), exploreLater, isPrivate, cover: chosen, coverOnly: images.findLast((image) => !image.noteId)?.id ?? null },
    connections: relationships
      .filter((link) => link.source === id || link.target === id)
      .map((link) => {
        const outgoing = link.source === id;
        const otherId = outgoing ? link.target : link.source;
        return { id: link.id, outgoing, type: link.type, explanation: link.explanation, otherId, otherTitle: titles.get(otherId) ?? "" };
      }),
    sources: topic.sources,
    timeline: topic.notes.map((note) => ({ ...note, images: images.filter((image) => image.noteId === note.id).map((image) => image.id) })),
    usedTypes: [...new Set(relationships.map((link) => link.type))],
  };
}

function discoveries({ topics, relationships }: Library): Discovery[] {
  const started = topics.filter((topic) => !topic.exploreLater).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const byId = new Map(started.map((topic) => [topic.id, topic]));
  const ledTo = new Map<string, Link[]>();
  for (const link of relationships) if (link.type === LED_TO) ledTo.set(link.source, [...(ledTo.get(link.source) ?? []), link]);
  function trail(id: string, seen: Set<string>): Discovery[] {
    const found = (ledTo.get(id) ?? []).flatMap(({ target }) => {
      const topic = byId.get(target);
      if (!topic || seen.has(target)) return [];
      seen.add(target);
      return [topic];
    });
    return found.map((topic) => ({ ...card(topic), discoveries: topic.isMaster ? [] : trail(topic.id, seen) }));
  }
  return started.filter((topic) => topic.isMaster).map((master) => ({ ...card(master), discoveries: trail(master.id, new Set([master.id])) }));
}

function rabbitHoles({ topics, relationships }: Library): RabbitHole[] {
  const titles = new Map(topics.map((topic) => [topic.id, topic.title]));
  return topics
    .filter((topic) => topic.exploreLater)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((topic) => {
      const origin = relationships.find((link) => link.target === topic.id && link.type === LED_TO);
      const { id, title, shortDescription, status, savedFrom } = topic;
      return { id, title, shortDescription, status, ...coverOf(topic), url: topic.sources[0]?.url ?? null, from: (origin && titles.get(origin.source)) ?? (savedFrom && `@${savedFrom}`) };
    });
}

const HEIGHT = 44;
/** As in src/lib/graph.ts. */
const widthOf = ({ title, status, exploreLater }: Topic) => Math.max(72, 34 + title.length * 8) + (status === "personal" || exploreLater ? 20 : 0);

/** The brain as it was last seen. What is new since then goes near the topic it came from, or around the brain, until the server finds it a place. */
function graph({ topics, relationships }: Library, last: Graph | undefined): Graph | undefined {
  if (!last) return undefined;
  const places = new Map(last.concepts.map(({ id, x, y, z }) => [id, { x, y, z }]));
  const fresh = topics.filter((topic) => !places.has(topic.id));
  fresh.forEach((topic, i) => {
    const angle = 0.6 + (places.size + i) * 2.4; // the golden angle
    const height = (((i * 0.382 + 0.3) % 1) * 2 - 1) * 0.6;
    const across = Math.sqrt(1 - height * height);
    const way = { x: Math.cos(angle) * across, y: height, z: Math.sin(angle) * across };
    const parent = relationships.map((link) => (link.target === topic.id ? places.get(link.source) : undefined)).find(Boolean);
    const from = parent ?? { x: 0, y: 0, z: 0 };
    const far = parent ? 130 : topic.exploreLater ? 215 : 300;
    const out = parent ? Math.hypot(parent.x, parent.y, parent.z) || 1 : 1;
    places.set(topic.id, { x: from.x + (way.x * 0.6 + from.x / out) * far, y: from.y + (way.y * 0.6 + from.y / out) * far, z: from.z + (way.z * 0.6 + from.z / out) * far });
  });
  const started = new Set(topics.filter((topic) => !topic.exploreLater).map((topic) => topic.id));
  return {
    brain: last.brain,
    concepts: topics.map(
      (topic): GraphNode => ({ ...summary(topic), exploreLater: topic.exploreLater, isSample: topic.isSample, images: topic.images.filter((image) => image.noteId).map((image) => image.id), ...places.get(topic.id)!, width: widthOf(topic), height: HEIGHT }),
    ),
    relationships: relationships.filter((link) => started.has(link.source) && started.has(link.target)),
  };
}

const TOPIC = /^\/concepts\/([^/]+)$/;

/** What the server would answer, or nothing when this isn't about someone's own topics. */
export function answer(library: Library, path: string, lastGraph: Graph | undefined): unknown {
  const [name, query = ""] = path.split("?");
  const options = new URLSearchParams(query);
  switch (name) {
    case "/concepts":
      return list(library, options);
    case "/search":
      return search(library, options);
    case "/tags":
      return tagsOf(library);
    case "/discoveries":
      return discoveries(library);
    case "/rabbit-holes":
      return rabbitHoles(library);
    case "/universe":
      return graph(library, lastGraph);
    default:
      return TOPIC.test(name) ? detail(library, name.match(TOPIC)![1]) : undefined;
  }
}

const text = (body: Change["body"], key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
const escape = (words: string) => words.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Which changes can wait for the internet. */
const WAITS: [Change["method"], RegExp][] = [
  ["POST", /^\/concepts$/],
  ["PATCH", /^\/concepts\/([^/]+)$/],
  ["DELETE", /^\/concepts\/([^/]+)$/],
  ["POST", /^\/concepts\/([^/]+)\/start$/],
  ["POST", /^\/concepts\/([^/]+)\/cover$/],
  ["POST", /^\/concepts\/([^/]+)\/notes$/],
  ["POST", /^\/concepts\/([^/]+)\/images$/],
  ["PATCH", /^\/notes\/([^/]+)$/],
  ["DELETE", /^\/notes\/([^/]+)$/],
  ["DELETE", /^\/images\/([^/]+)$/],
];
export const canWait = (method: string, path: string) => WAITS.some(([one, pattern]) => one === method && pattern.test(path));

/** Makes a change on the phone's copy. Returns what the server would answer. `now` is when it was made. */
export function apply(library: Library, { method, path, body }: Change, now = new Date().toISOString()): unknown {
  const [, kind, id, part] = path.split("/");
  const { topics } = library;
  if (kind === "concepts" && !id) return capture(library, body, now);

  if (kind === "concepts") {
    const topic = topics.find((one) => one.id === id);
    if (method === "DELETE") {
      library.topics = topics.filter((one) => one !== topic);
      library.relationships = library.relationships.filter((link) => link.source !== id && link.target !== id);
    } else if (part === "images") {
      const noteId = text(body, "noteId") || null;
      const image = { id: text(body, "id"), noteId: body.cover ? null : noteId };
      if (topic && !topic.images.some((one) => one.id === image.id)) {
        if (body.cover) {
          topic.images = topic.images.filter((one) => one.noteId);
          topic.cover = image.id;
        }
        topic.images.push(image);
      }
      return { id: image.id };
    } else if (part === "cover") {
      if (topic) topic.cover = text(body, "cover") || null;
    } else if (part === "notes") {
      if (topic) addNote(topic, { id: text(body, "id"), at: text(body, "at") || now, html: text(body, "html") }, now);
      return { id: text(body, "id") };
    } else if (topic && part === "start") {
      Object.assign(topic, { exploreLater: false, isMaster: true, isSample: false, createdAt: now, updatedAt: now });
      return { title: topic.title };
    } else if (topic && method === "PATCH") {
      const { title, shortDescription, status, tags, isMaster, isPrivate } = body as Partial<Topic>;
      const next = { title: title?.trim(), shortDescription: shortDescription?.trim(), status, tags: tags && cleanTags(tags, tagsOf(library)), isMaster, isPrivate };
      Object.assign(topic, Object.fromEntries(Object.entries(next).filter(([, value]) => value !== undefined)), { isSample: false, updatedAt: now });
    }
    return { ok: true };
  }

  for (const topic of topics) {
    if (kind === "notes" && topic.notes.some((note) => note.id === id)) {
      if (method === "PATCH") topic.notes = topic.notes.map((note) => (note.id === id ? { ...note, html: text(body, "html") } : note));
      else {
        topic.notes = topic.notes.filter((note) => note.id !== id);
        topic.images = topic.images.filter((image) => image.noteId !== id);
      }
    }
    if (kind === "images" && topic.images.some((image) => image.id === id)) {
      const { noteId } = topic.images.find((image) => image.id === id)!;
      topic.images = topic.images.filter((image) => image.id !== id);
      if (noteId && !topic.images.some((image) => image.noteId === noteId)) topic.notes = topic.notes.filter((note) => note.id !== noteId || note.html !== "");
    }
  }
  return { ok: true };
}

function addNote(topic: Topic, note: Topic["notes"][number], now: string) {
  if (!topic.notes.some((other) => other.id === note.id)) topic.notes = [note, ...topic.notes].sort((a, b) => b.at.localeCompare(a.at));
  Object.assign(topic, { isSample: false, updatedAt: now });
}

function capture(library: Library, body: Change["body"], now: string): Saved {
  const { topics } = library;
  const [conceptId, newId, noteId, title, note, url, fromId] = ["conceptId", "newId", "noteId", "title", "shortDescription", "sourceUrl", "fromConceptId"].map((key) => text(body, key));
  const at = text(body, "at") || now;
  const isMaster = body.isMaster === true;
  const exploreLater = body.exploreLater === true;
  const tags = cleanTags((body.tags as string[] | undefined) ?? [], tagsOf(library));
  const existing = conceptId ? topics.find((topic) => topic.id === conceptId) : undefined;
  const id = conceptId || newId;
  let topic = existing ?? topics.find((one) => one.id === newId);
  if (existing) {
    Object.assign(existing, { tags: cleanTags([...existing.tags, ...tags]), isMaster: existing.isMaster || isMaster, exploreLater: existing.exploreLater && exploreLater, isSample: false, updatedAt: now });
    if (note) addNote(existing, { id: noteId, at, html: escape(note).split(/\r?\n/).map((line) => (line.trim() ? `<p>${line}</p>` : "<br>")).join("") }, now);
  } else if (!topic && !conceptId) {
    topic = { id, title, shortDescription: note, isMaster, status: (text(body, "status") || "unverified") as ConceptStatus, tags, exploreLater, isPrivate: false, isSample: false, cover: null, createdAt: at, updatedAt: now, savedFrom: null, notes: [], images: [], sources: [] };
    topics.push(topic);
  }
  if (topic && url && !topic.sources.some((source) => source.url === url)) topic.sources = [...topic.sources, { id: `source-${id}-${topic.sources.length}`, title: url.replace(/^https?:\/\//, "").split(/[/?#]/)[0], url }];
  const from = fromId !== id && topics.find((one) => one.id === fromId);
  if (from && !library.relationships.some((link) => link.source === from.id && link.target === id && link.type === LED_TO)) library.relationships.push({ id: `link-${from.id}-${id}`, source: from.id, target: id, type: LED_TO, explanation: "" });
  return { id, noteId: existing && note ? noteId : null, title: existing?.title ?? title, existed: !!conceptId, exploreLater: exploreLater && (existing?.exploreLater ?? true), nextFromId: isMaster ? id : from ? from.id : null };
}
