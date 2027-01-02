import "server-only";
import { and, asc, count, desc, eq, exists, gt, ilike, inArray, isNotNull, isNull, ne, not, or, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import { blocks, comments, conceptImages, concepts, follows, likes, notes, posts, profilePhotos, reports, users } from "@/db/schema";
import { captureConcept, covers, getConcept, getGraph, isId, isJpeg } from "@/lib/concepts";
import { SYNAPSE } from "@/lib/features";
import { cleanNote } from "@/lib/rich-text";

// Everything about seeing other people's brains. This is the only place that reads one person's topics for another,
// and it always goes through `seesPerson` and `seesTopic`. A viewer is a user's id, or null for a visitor to the website.

const HANDLE = /^[a-z0-9_]{3,20}$/;
const RESERVED = ["admin", "curio", "help", "support", "official", "team", "about", "privacy", "terms", "settings", "profile", "null", "undefined"];
/** A brain can have any colour, written like #9b6bff. */
const isColor = (value: string) => /^#[0-9a-f]{6}$/.test(value);

const COMMENT_MAX = 1000;
const COMMENTS_AT_ONCE = 20; // in ten minutes

const like = (q: string) => `%${q.replace(/[%_\\]/g, "\\$&")}%`;

/** That neither of two people blocked the other. */
async function notBlocked(viewer: string | null, person: SQL | typeof users.id | typeof comments.userId) {
  if (!viewer) return undefined;
  const db = await getDb();
  return not(exists(db.select({ id: blocks.id }).from(blocks).where(or(and(eq(blocks.userId, viewer), eq(blocks.blockedId, person)), and(eq(blocks.blockedId, viewer), eq(blocks.userId, person))))));
}

/** People can be seen once they share their brain. Everyone can look at their own the way others would. */
async function seesPerson(viewer: string | null) {
  const open = and(eq(users.isPublic, true), isNotNull(users.handle));
  return and(viewer ? or(open, eq(users.id, viewer)) : open, await notBlocked(viewer, users.id));
}

/** A topic can be seen when its owner can, and it is neither hidden nor waiting in Rabbit Holes. */
const seesTopic = async (viewer: string | null) => and(eq(concepts.isPrivate, false), eq(concepts.exploreLater, false), await seesPerson(viewer));

/** A note in Synapse can be seen by everyone who is signed in, unless its topic is "Only me" or one of them blocked the other. While Synapse is on hold, nobody sees any. */
const seesPost = async (viewer: string) => and(SYNAPSE ? undefined : sql`false`, isNotNull(users.handle), eq(concepts.isPrivate, false), await notBlocked(viewer, users.id));

/** What is read to show who someone is. */
const who = { handle: users.handle, name: users.name, avatar: users.avatar, brainColor: users.brainColor };
const person = { id: users.id, bio: users.bio, ...who };
type Row = { handle: string | null; name: string; avatar: string | null; brainColor: string | null };
/** Someone who picked a colour for their brain has a ring in it around their picture. App version 0.6.0 looks at `pro` for that. */
const shown = ({ handle, name, avatar, brainColor }: Row) => ({ handle: handle ?? "", name, avatar, pro: brainColor !== null, color: brainColor });

// ---------- your own profile

export async function getMe(userId: string) {
  const db = await getDb();
  const [[me], [liked], [followed], activity] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)),
    db.select({ total: count() }).from(likes).innerJoin(concepts, eq(likes.conceptId, concepts.id)).where(eq(concepts.userId, userId)),
    db.select({ total: count() }).from(follows).where(eq(follows.followedId, userId)),
    getActivity(userId),
  ]);
  return { email: me.email, handle: me.handle, name: me.name, bio: me.bio, avatar: me.avatar, isPublic: me.isPublic, pro: true, brainColor: me.brainColor, likes: liked.total, followers: followed.total, unseen: activity.filter((one) => one.isNew).length };
}

/** What is wrong with a username, or null when someone can have it. `userId` is null for someone who didn’t sign in yet. */
export async function checkHandle(userId: string | null, handle: string): Promise<"handle" | "handle-taken" | null> {
  if (!HANDLE.test(handle) || RESERVED.includes(handle)) return "handle";
  const db = await getDb();
  const [taken] = await db.select({ id: users.id }).from(users).where(and(eq(users.handle, handle), userId ? ne(users.id, userId) : undefined));
  return taken ? "handle-taken" : null;
}

export type ProfileError = "name" | "handle" | "handle-taken";
export type ProfileEdit = { name?: string; handle?: string; bio?: string; avatar?: string; isPublic?: boolean; brainColor?: string };

export async function editMe(userId: string, edit: ProfileEdit): Promise<ProfileError | null> {
  const db = await getDb();
  const [me] = await db.select().from(users).where(eq(users.id, userId));
  const name = edit.name?.replace(/\s+/g, " ").trim().slice(0, 50);
  const handle = edit.handle?.replace(/^@/, "").toLowerCase();
  if (name === "") return "name";
  const wrong = handle === undefined ? null : await checkHandle(userId, handle);
  if (wrong) return wrong;
  if (edit.isPublic && !(name ?? me.name)) return "name";
  if (edit.isPublic && !(handle ?? me.handle)) return "handle";
  const color = edit.brainColor?.toLowerCase();
  const brainColor = color === undefined ? undefined : isColor(color) ? color : null;
  const avatar = edit.avatar === undefined ? undefined : /^[a-z0-9-]{1,24}$/.test(edit.avatar) ? edit.avatar : null;
  const changes = { name, handle, bio: edit.bio?.trim().slice(0, 200), avatar, isPublic: edit.isPublic, brainColor };
  if (Object.values(changes).every((value) => value === undefined)) return null;
  try {
    await db.update(users).set(changes).where(eq(users.id, userId));
    if (avatar !== undefined) await db.delete(profilePhotos).where(eq(profilePhotos.userId, userId)); // dots took its place
  } catch (error) {
    if (handle && handle !== me.handle) return "handle-taken"; // someone else was just faster
    throw error;
  }
  return null;
}

const PROFILE_PHOTO_MAX = 400 * 1024; // the app sends a small square

/** Uses a photo, a base64 JPEG, as someone's picture. */
export async function setProfilePhoto(userId: string, base64: string) {
  const bytes = Buffer.from(base64, "base64");
  if (!isJpeg(bytes) || bytes.length > PROFILE_PHOTO_MAX) return false;
  const db = await getDb();
  const photo = { id: crypto.randomUUID(), data: sql`decode(${bytes.toString("base64")}, 'base64')` };
  await db.insert(profilePhotos).values({ userId, ...photo }).onConflictDoUpdate({ target: profilePhotos.userId, set: photo });
  await db.update(users).set({ avatar: `photo:${photo.id}` }).where(eq(users.id, userId));
  return true;
}

/** Someone's photo, for people who are signed in and not blocked, and for visitors when that person shares their brain. Its id is only known to those who were shown the person. */
export async function getProfilePhoto(viewer: string | null, id: string): Promise<Buffer | null> {
  if (!isId(id)) return null;
  const db = await getDb();
  const [photo] = await db
    .select({ base64: sql<string>`encode(${profilePhotos.data}, 'base64')` })
    .from(profilePhotos)
    .innerJoin(users, eq(profilePhotos.userId, users.id))
    .where(and(eq(profilePhotos.id, id), viewer ? await notBlocked(viewer, users.id) : await seesPerson(null)));
  return photo ? Buffer.from(photo.base64, "base64") : null;
}

/** The colour someone gave their brain. */
export async function getBrainColor(userId: string) {
  const db = await getDb();
  const [user] = await db.select({ color: users.brainColor }).from(users).where(eq(users.id, userId));
  return user?.color ?? null;
}

/** Deletes the account and everything in it. */
export async function deleteMe(userId: string) {
  const db = await getDb();
  await db.delete(users).where(eq(users.id, userId));
}

// ---------- other people

const sharedTopics = sql<number>`(select count(*)::int from ${concepts} c where c.user_id = ${users}.id and not c.is_private and not c.explore_later)`;
const likesOf = sql<number>`(select count(*)::int from ${likes} l join ${concepts} c on c.id = l.concept_id where c.user_id = ${users}.id and not c.is_private and not c.explore_later)`;

const followersOf = sql<number>`(select count(*)::int from ${follows} f where f.followed_id = ${users}.id)`;

/** People who share their brain, the most liked first. */
export async function listPeople(viewer: string, query: string) {
  const q = query.trim().replace(/^@/, "");
  const db = await getDb();
  const rows = await db
    .select({ ...person, topics: sharedTopics, likes: likesOf })
    .from(users)
    .where(and(await seesPerson(viewer), ne(users.id, viewer), q ? or(ilike(users.name, like(q)), ilike(users.handle, like(q))) : sql`${sharedTopics} > 0`))
    .orderBy(desc(likesOf), desc(sharedTopics), asc(users.handle))
    .limit(40);
  return rows.map(({ topics, likes, bio, ...row }) => ({ ...shown(row), bio, topics, likes }));
}

async function findPerson(viewer: string | null, handle: string) {
  if (!HANDLE.test(handle)) return null;
  const db = await getDb();
  const [found] = await db
    .select({ ...person, likes: likesOf, followers: followersOf })
    .from(users)
    .where(and(eq(users.handle, handle), await seesPerson(viewer)));
  return found ?? null;
}

/** Someone's brain as others see it. */
export async function getPerson(viewer: string | null, handle: string) {
  const found = await findPerson(viewer, handle);
  if (!found) return null;
  const db = await getDb();
  const [graph, coverFor, visited] = await Promise.all([
    getGraph(found.id, true),
    covers(found.id),
    viewer ? db.update(follows).set({ seenAt: new Date() }).where(and(eq(follows.userId, viewer), eq(follows.followedId, found.id))).returning({ id: follows.id }) : [],
  ]);
  return {
    person: { ...shown(found), bio: found.bio, likes: found.likes, followers: found.followers, following: visited.length > 0, mine: found.id === viewer },
    brainColor: found.brainColor,
    graph,
    topics: graph.concepts.map(({ id, title, shortDescription, isMaster, status, tags }) => ({ id, title, shortDescription, isMaster, status, tags, ...coverFor(id) })),
  };
}

export async function setBlocked(userId: string, handle: string, blocked: boolean) {
  const db = await getDb();
  const [other] = await db.select({ id: users.id }).from(users).where(and(eq(users.handle, handle), ne(users.id, userId)));
  if (!other) return false;
  if (blocked) {
    await db.insert(blocks).values({ userId, blockedId: other.id }).onConflictDoNothing();
    await db.delete(follows).where(or(and(eq(follows.userId, userId), eq(follows.followedId, other.id)), and(eq(follows.userId, other.id), eq(follows.followedId, userId))));
  }
  else await db.delete(blocks).where(and(eq(blocks.userId, userId), eq(blocks.blockedId, other.id)));
  return true;
}

export async function listBlocked(userId: string) {
  const db = await getDb();
  const rows = await db.select(person).from(blocks).innerJoin(users, eq(blocks.blockedId, users.id)).where(eq(blocks.userId, userId)).orderBy(desc(blocks.createdAt));
  return rows.map(shown);
}

/** Puts someone's brain in your orbit, or lets it go. */
export async function setFollowing(userId: string, handle: string, following: boolean) {
  const db = await getDb();
  if (!following) {
    const [other] = await db.select({ id: users.id }).from(users).where(eq(users.handle, handle));
    if (other) await db.delete(follows).where(and(eq(follows.userId, userId), eq(follows.followedId, other.id)));
    return true;
  }
  const found = await findPerson(userId, handle);
  if (!found || found.id === userId) return false;
  await db.insert(follows).values({ userId, followedId: found.id }).onConflictDoNothing();
  return true;
}

/** The brains in someone's orbit, those with something new first, and the newest topics from all of them. */
export async function getOrbit(userId: string) {
  const db = await getDb();
  const sees = await seesPerson(userId);
  const open = and(eq(concepts.isPrivate, false), eq(concepts.exploreLater, false));
  const fresh = sql<number>`(select count(*)::int from ${concepts} c where c.user_id = ${users}.id and not c.is_private and not c.explore_later and c.created_at > ${follows}.seen_at)`;
  const [people, latest] = await Promise.all([
    db.select({ ...who, fresh }).from(follows).innerJoin(users, eq(follows.followedId, users.id)).where(and(eq(follows.userId, userId), sees)).orderBy(desc(fresh), desc(follows.createdAt)).limit(100),
    db.select({ id: concepts.id, title: concepts.title, at: concepts.createdAt, ...who }).from(concepts).innerJoin(users, eq(concepts.userId, users.id)).innerJoin(follows, and(eq(follows.followedId, users.id), eq(follows.userId, userId))).where(and(open, sees)).orderBy(desc(concepts.createdAt)).limit(12),
  ]);
  return { people: people.map(({ fresh, ...row }) => ({ ...shown(row), fresh })), latest: latest.map(({ id, title, at, ...row }) => ({ id, title, at: at.toISOString(), by: shown(row) })) };
}

// ---------- a topic in someone's brain

async function findTopic(viewer: string | null, id: string) {
  if (!isId(id)) return null;
  const db = await getDb();
  const [found] = await db.select({ ...person, conceptId: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, tags: concepts.tags }).from(concepts).innerJoin(users, eq(concepts.userId, users.id)).where(and(eq(concepts.id, id), await seesTopic(viewer)));
  return found ?? null;
}

export async function getSharedTopic(viewer: string | null, id: string) {
  const found = await findTopic(viewer, id);
  if (!found) return null;
  const db = await getDb();
  const [full, [{ total }], liked, savedAs] = await Promise.all([
    getConcept(found.id, id),
    db.select({ total: count() }).from(likes).where(and(eq(likes.conceptId, id), isNull(likes.postId))),
    viewer ? db.select({ id: likes.id }).from(likes).where(and(eq(likes.conceptId, id), isNull(likes.postId), eq(likes.userId, viewer))) : [],
    viewer ? db.select({ id: concepts.id }).from(concepts).where(and(eq(concepts.userId, viewer), eq(concepts.savedFromId, id))).limit(1) : [],
  ]);
  if (!full) return null;
  // Connections only show when the topic at the other end may be seen too.
  const others = full.connections.map((one) => one.otherId);
  const open = others.length ? await db.select({ id: concepts.id }).from(concepts).where(and(inArray(concepts.id, others), eq(concepts.isPrivate, false), eq(concepts.exploreLater, false))) : [];
  const visible = new Set(open.map((one) => one.id));
  const { title, shortDescription, tags, status, isMaster, image, dots } = full.concept;
  return {
    concept: { id, title, shortDescription, tags, status, isMaster, image, dots },
    person: shown(found),
    mine: found.id === viewer,
    timeline: full.timeline.map((entry) => ({ ...entry, html: cleanNote(entry.html) })),
    connections: full.connections.filter((one) => visible.has(one.otherId)),
    sources: full.sources,
    likes: total,
    liked: liked.length > 0,
    savedId: savedAs[0]?.id ?? null,
    comments: await getComments(viewer, found.id, and(eq(comments.conceptId, id), isNull(comments.postId))),
  };
}

/** A picture in a topic that can be seen, or in a note in Synapse. */
export async function getSharedImage(viewer: string | null, id: string): Promise<Buffer | null> {
  if (!isId(id)) return null;
  const db = await getDb();
  const [image] = await db
    .select({ base64: sql<string>`encode(${conceptImages.data}, 'base64')` })
    .from(conceptImages)
    .innerJoin(concepts, eq(conceptImages.conceptId, concepts.id))
    .innerJoin(users, eq(concepts.userId, users.id))
    .leftJoin(posts, eq(posts.noteId, conceptImages.noteId))
    .where(and(eq(conceptImages.id, id), viewer ? or(await seesTopic(viewer), and(isNotNull(posts.id), await seesPost(viewer))) : await seesTopic(viewer)));
  return image ? Buffer.from(image.base64, "base64") : null;
}

export async function setLiked(userId: string, id: string, liked: boolean) {
  const db = await getDb();
  if (!liked) {
    if (isId(id)) await db.delete(likes).where(and(eq(likes.conceptId, id), isNull(likes.postId), eq(likes.userId, userId)));
    return true;
  }
  const found = await findTopic(userId, id);
  if (!found || found.id === userId) return false;
  await db.insert(likes).values({ userId, conceptId: id }).onConflictDoNothing();
  return true;
}

/** Puts someone's topic in your Rabbit Holes: its name, what it is and its tags. Their notes stay theirs. */
export const saveTopic = async (userId: string, id: string) => keepTopic(userId, await findTopic(userId, id));

async function keepTopic(userId: string, found: { id: string; conceptId: string; title: string; shortDescription: string; tags: string[] } | null) {
  if (!found || found.id === userId) return null;
  const id = found.conceptId;
  const db = await getDb();
  const before = await db.select({ id: concepts.id }).from(concepts).where(and(eq(concepts.userId, userId), eq(concepts.savedFromId, id))).limit(1);
  if (before[0]) return { id: before[0].id, existed: true };
  const saved = await captureConcept(userId, { conceptId: "", title: found.title, shortDescription: found.shortDescription, detailedNotes: "", status: "", isMaster: false, exploreLater: true, tags: found.tags, sourceUrl: "", fromConceptId: "", sameName: "ask" });
  if (!saved) return null;
  if (saved.duplicate) return { id: saved.duplicate.id, existed: true }; // there is a topic of that name already
  await db.update(concepts).set({ savedFromId: id, savedAt: new Date() }).where(and(eq(concepts.id, saved.id), eq(concepts.userId, userId)));
  return { id: saved.id, existed: false };
}

// ---------- comments

async function getComments(viewer: string | null, owner: string, on: SQL | undefined) {
  const db = await getDb();
  const rows = await db
    .select({ id: comments.id, body: comments.body, at: comments.createdAt, userId: comments.userId, ...who, isPublic: users.isPublic })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(and(on, await notBlocked(viewer, comments.userId)))
    .orderBy(asc(comments.createdAt))
    .limit(200);
  return rows.map(({ id, body, at, userId, isPublic, ...by }) => ({ id, body, at: at.toISOString(), by: { ...shown(by), isPublic }, mine: userId === viewer, canDelete: viewer !== null && (userId === viewer || owner === viewer) }));
}

export type CommentError = "not-found" | "comment-empty" | "profile-needed" | "too-many";

/** Comments on a topic, or with `inSynapse` on a post. */
export async function addComment(userId: string, id: string, text: string, inSynapse = false): Promise<CommentError | null> {
  const body = text.trim().slice(0, COMMENT_MAX);
  if (!body) return "comment-empty";
  const found = await (inSynapse ? findPost(userId, id) : findTopic(userId, id));
  if (!found) return "not-found";
  const db = await getDb();
  const [[me], [recent]] = await Promise.all([
    db.select({ handle: users.handle, name: users.name }).from(users).where(eq(users.id, userId)),
    db.select({ total: count() }).from(comments).where(and(eq(comments.userId, userId), gt(comments.createdAt, new Date(Date.now() - 10 * 60 * 1000)))),
  ]);
  if (!me?.handle || !me.name) return "profile-needed"; // so others know who is talking
  if (recent.total >= COMMENTS_AT_ONCE) return "too-many";
  await db.insert(comments).values({ userId, conceptId: found.conceptId, postId: inSynapse ? id : null, body });
  return null;
}

/** A comment can be deleted by who wrote it, and by the owner of the topic it is on. */
export async function removeComment(userId: string, id: string) {
  if (!isId(id)) return;
  const db = await getDb();
  const owned = db.select({ id: concepts.id }).from(concepts).where(eq(concepts.userId, userId));
  await db.delete(comments).where(and(eq(comments.id, id), or(eq(comments.userId, userId), inArray(comments.conceptId, owned))));
}

// ---------- Synapse: notes that people put out for everyone

const POSTS_AT_ONCE = 15; // in an hour
const PAGE = 12;

async function findPost(viewer: string, id: string) {
  if (!isId(id)) return null;
  const db = await getDb();
  const [found] = await db
    .select({ ...person, postId: posts.id, conceptId: concepts.id, title: concepts.title, shortDescription: concepts.shortDescription, tags: concepts.tags, body: notes.body })
    .from(posts)
    .innerJoin(notes, eq(posts.noteId, notes.id))
    .innerJoin(concepts, eq(notes.conceptId, concepts.id))
    .innerJoin(users, eq(posts.userId, users.id))
    .where(and(eq(posts.id, id), await seesPost(viewer)));
  return found ?? null;
}

/** A post the way the app gets it, without what is only needed for finding the next part. */
function sent<T extends { place: string }>(row: T): Omit<T, "place"> {
  const post: Partial<T> = { ...row };
  delete post.place;
  return post as Omit<T, "place">;
}

async function readPosts(viewer: string, where: SQL | undefined, limit: number) {
  const db = await getDb();
  const rows = await db
    .select({
      ...who,
      isPublic: users.isPublic,
      userId: users.id,
      id: posts.id,
      noteId: posts.noteId,
      at: posts.createdAt,
      exact: sql<string>`${posts.createdAt}::text`, // a date in JavaScript is less exact, and would skip or repeat posts
      html: notes.body,
      conceptId: concepts.id,
      title: concepts.title,
      status: concepts.status,
      isMaster: concepts.isMaster,
      later: concepts.exploreLater,
      tags: concepts.tags,
      cover: concepts.cover,
      likes: sql<number>`(select count(*)::int from ${likes} l where l.post_id = ${posts}.id)`,
      liked: sql<boolean>`exists (select 1 from ${likes} l where l.post_id = ${posts}.id and l.user_id = ${viewer})`,
      comments: sql<number>`(select count(*)::int from ${comments} c where c.post_id = ${posts}.id)`,
      saved: sql<boolean>`exists (select 1 from ${concepts} mine where mine.user_id = ${viewer} and mine.saved_from_id = ${concepts}.id)`,
    })
    .from(posts)
    .innerJoin(notes, eq(posts.noteId, notes.id))
    .innerJoin(concepts, eq(notes.conceptId, concepts.id))
    .innerJoin(users, eq(posts.userId, users.id))
    .where(and(where, await seesPost(viewer)))
    .orderBy(desc(posts.createdAt), desc(posts.id))
    .limit(limit);
  const images = rows.length ? await db.select({ id: conceptImages.id, noteId: conceptImages.noteId }).from(conceptImages).where(inArray(conceptImages.noteId, rows.map((row) => row.noteId))).orderBy(asc(conceptImages.createdAt)) : [];
  return rows.map(({ id, noteId, at, exact, html, conceptId, title, status, isMaster, later, tags, cover, likes, liked, comments, saved, userId, isPublic, ...row }) => ({
    id,
    at: at.toISOString(),
    place: `${exact}|${id}`,
    topic: { title, status, isMaster, tags, dots: cover?.startsWith("dots:") ? cover.slice(5) : null, openId: userId === viewer || (isPublic && !later) ? conceptId : null }, // `openId` only when the topic itself may be opened
    html: cleanNote(html),
    images: images.filter((image) => image.noteId === noteId).map((image) => image.id),
    by: { ...shown(row), isPublic },
    mine: userId === viewer,
    likes,
    liked,
    comments,
    saved,
  }));
}

/** What is in Synapse, the newest first: from everyone, from the brains in your orbit, or from one person. `after` is where the part before it ended. */
export async function getFeed(viewer: string, from: { orbit?: boolean; handle?: string }, after: string | null) {
  const db = await getDb();
  const [, at, last] = after?.match(/^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(?:\.\d+)?[+-]\d\d(?::\d\d)?)\|([0-9a-f-]{36})$/) ?? [];
  const followed = db.select({ id: follows.followedId }).from(follows).where(eq(follows.userId, viewer));
  const rows = await readPosts(
    viewer,
    and(
      from.orbit ? or(inArray(posts.userId, followed), eq(posts.userId, viewer)) : undefined,
      from.handle !== undefined ? eq(users.handle, from.handle) : undefined,
      at && isId(last) ? sql`(${posts.createdAt}, ${posts.id}) < (${at}::timestamptz, ${last}::uuid)` : undefined,
    ),
    PAGE + 1,
  );
  const page = rows.slice(0, PAGE);
  return { posts: page.map(sent), next: rows.length > PAGE ? page[page.length - 1].place : null };
}

export async function getPost(viewer: string, id: string) {
  if (!isId(id)) return null;
  const [found] = await readPosts(viewer, eq(posts.id, id), 1);
  if (!found) return null;
  const post = sent(found);
  return { post, comments: await getComments(viewer, post.mine ? viewer : "", eq(comments.postId, id)) };
}

/** Your newest notes, to choose one for Synapse. `postId` is set for those that are already there. */
export async function listMyNotes(userId: string) {
  const db = await getDb();
  const rows = await db
    .select({ id: notes.id, conceptId: notes.conceptId, title: concepts.title, html: notes.body, at: notes.createdAt, postId: posts.id, image: sql<string | null>`(select i.id from ${conceptImages} i where i.note_id = ${notes}.id order by i.created_at limit 1)` })
    .from(notes)
    .innerJoin(concepts, eq(notes.conceptId, concepts.id))
    .leftJoin(posts, eq(posts.noteId, notes.id))
    .where(and(eq(notes.userId, userId), eq(concepts.isPrivate, false)))
    .orderBy(desc(notes.createdAt))
    .limit(60);
  return rows.map((row) => ({ ...row, at: row.at.toISOString() }));
}

export async function postOfNote(userId: string, noteId: string) {
  if (!isId(noteId)) return null;
  const db = await getDb();
  const [found] = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.noteId, noteId), eq(posts.userId, userId)));
  return found?.id ?? null;
}

export type PostError = "not-found" | "profile-needed" | "topic-private" | "too-many-posts";

/** Puts one of your notes in Synapse. */
export async function addPost(userId: string, noteId: string): Promise<{ id: string } | PostError> {
  if (!SYNAPSE || !isId(noteId)) return "not-found";
  const db = await getDb();
  const [[me], [note], [recent]] = await Promise.all([
    db.select({ handle: users.handle, name: users.name }).from(users).where(eq(users.id, userId)),
    db.select({ isPrivate: concepts.isPrivate }).from(notes).innerJoin(concepts, eq(notes.conceptId, concepts.id)).where(and(eq(notes.id, noteId), eq(notes.userId, userId))),
    db.select({ total: count() }).from(posts).where(and(eq(posts.userId, userId), gt(posts.createdAt, new Date(Date.now() - 60 * 60 * 1000)))),
  ]);
  if (!note) return "not-found";
  if (note.isPrivate) return "topic-private";
  if (!me?.handle || !me.name) return "profile-needed";
  const before = await postOfNote(userId, noteId);
  if (before) return { id: before };
  if (recent.total >= POSTS_AT_ONCE) return "too-many-posts";
  await db.insert(posts).values({ userId, noteId }).onConflictDoNothing();
  return { id: (await postOfNote(userId, noteId))! };
}

/** Takes a note out of Synapse, with its likes and comments there. The note itself stays. */
export async function removePost(userId: string, id: string) {
  if (!isId(id)) return;
  const db = await getDb();
  await db.delete(posts).where(and(eq(posts.id, id), eq(posts.userId, userId)));
}

export async function setPostLiked(userId: string, id: string, liked: boolean) {
  const db = await getDb();
  if (!liked) {
    if (isId(id)) await db.delete(likes).where(and(eq(likes.postId, id), eq(likes.userId, userId)));
    return true;
  }
  const found = await findPost(userId, id);
  if (!found || found.id === userId) return false;
  await db.insert(likes).values({ userId, conceptId: found.conceptId, postId: id }).onConflictDoNothing();
  return true;
}

/** Puts the topic of a post in your Rabbit Holes. */
export const savePost = async (userId: string, id: string) => keepTopic(userId, await findPost(userId, id));

// ---------- reports

export const REASONS = ["spam", "abuse", "harmful", "copied", "other"];

/** Keeps a report with a copy of what it is about. A person is given by their handle, and anything else by its id. */
export async function report(userId: string, kind: string, target: string, reason: string) {
  if (!REASONS.includes(reason)) return false;
  const db = await getDb();
  let about: { id: string; content: string } | null = null;
  if (kind === "person") {
    const found = await findPerson(userId, target);
    about = found && { id: found.id, content: `@${found.handle} ${found.name}: ${found.bio}` };
  } else if (kind === "topic") {
    const found = await findTopic(userId, target);
    about = found && { id: target, content: `@${found.handle}: ${found.title}. ${found.shortDescription}` };
  } else if (kind === "post") {
    const found = await findPost(userId, target);
    about = found && { id: target, content: `@${found.handle}: ${found.title}. ${found.body.replace(/<[^>]+>/g, " ")}` };
  } else if (kind === "comment" && isId(target)) {
    const [found] = await db.select({ id: comments.id, conceptId: comments.conceptId, postId: comments.postId, body: comments.body, handle: users.handle }).from(comments).innerJoin(users, eq(comments.userId, users.id)).where(eq(comments.id, target));
    about = found && (await (found.postId ? findPost(userId, found.postId) : findTopic(userId, found.conceptId))) ? { id: found.id, content: `@${found.handle}: ${found.body}` } : null;
  }
  if (!about) return false;
  await db.insert(reports).values({ userId, kind: kind as "person" | "topic" | "comment" | "post", targetId: about.id, reason, content: about.content.slice(0, 2000) });
  return true;
}

// ---------- what others did with your topics

export async function getActivity(userId: string) {
  const db = await getDb();
  const by = { ...who, isPublic: users.isPublic };
  const copy = alias(concepts, "copy"); // the topic as it is in the other person's Rabbit Holes
  const topic = { conceptId: concepts.id, title: concepts.title };
  const open = await notBlocked(userId, users.id);
  const given = (postId: typeof likes.postId | typeof comments.postId) => (SYNAPSE ? undefined : isNull(postId)); // not what was given in Synapse while it is on hold
  const [[me], liked, commented, saved, followed] = await Promise.all([
    db.select({ seenAt: users.activitySeenAt }).from(users).where(eq(users.id, userId)),
    db.select({ id: likes.id, at: likes.createdAt, postId: likes.postId, ...topic, ...by }).from(likes).innerJoin(concepts, eq(likes.conceptId, concepts.id)).innerJoin(users, eq(likes.userId, users.id)).where(and(eq(concepts.userId, userId), open, given(likes.postId))).orderBy(desc(likes.createdAt)).limit(50),
    db.select({ id: comments.id, at: comments.createdAt, body: comments.body, postId: comments.postId, ...topic, ...by }).from(comments).innerJoin(concepts, eq(comments.conceptId, concepts.id)).innerJoin(users, eq(comments.userId, users.id)).where(and(eq(concepts.userId, userId), ne(comments.userId, userId), open, given(comments.postId))).orderBy(desc(comments.createdAt)).limit(50),
    db.select({ id: copy.id, at: copy.savedAt, ...topic, ...by }).from(copy).innerJoin(concepts, eq(copy.savedFromId, concepts.id)).innerJoin(users, eq(copy.userId, users.id)).where(and(eq(concepts.userId, userId), isNotNull(copy.savedAt), open)).orderBy(desc(copy.savedAt)).limit(50),
    db.select({ id: follows.id, at: follows.createdAt, ...by }).from(follows).innerJoin(users, eq(follows.userId, users.id)).where(and(eq(follows.followedId, userId), open)).orderBy(desc(follows.createdAt)).limit(50),
  ]);
  const none = { conceptId: null, title: null, postId: null };
  return [
    ...liked.map((one) => ({ ...one, kind: "like" as const, body: null })),
    ...commented.map((one) => ({ ...one, kind: "comment" as const })),
    ...saved.map((one) => ({ ...one, postId: null, kind: "save" as const, body: null, at: one.at! })),
    ...followed.map((one) => ({ ...one, ...none, kind: "follow" as const, body: null })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 50)
    .map(({ id, kind, at, conceptId, postId, title, body, isPublic, ...row }) => ({ id, kind, at: at.toISOString(), isNew: at > me.seenAt, conceptId, postId, title, body, by: { ...shown(row), isPublic } }));
}

export async function sawActivity(userId: string) {
  const db = await getDb();
  await db.update(users).set({ activitySeenAt: new Date() }).where(eq(users.id, userId));
}
