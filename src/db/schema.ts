import { sql } from "drizzle-orm";
import { type AnyPgColumn, boolean, check, customType, date, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  // The profile others see. Nothing is shown to anyone until `isPublic` is turned on, which needs a name and a handle.
  handle: text("handle").unique(),
  name: text("name").notNull().default(""),
  bio: text("bio").notNull().default(""),
  avatar: text("avatar"), // a dot pattern from the app's set, or "photo:" with the id of their photo
  isPublic: boolean("is_public").notNull().default(false),
  activitySeenAt: timestamp("activity_seen_at", { withTimezone: true }).notNull().defaultNow(),
  // Not used: everything in Curio is free.
  plan: text("plan").$type<"free" | "pro">().notNull().default("free"),
  planUntil: timestamp("plan_until", { withTimezone: true }),
  brainColor: text("brain_color"),
  welcomedAt: timestamp("welcomed_at", { withTimezone: true }), // when they finished or skipped the welcome
  createdAt: createdAt(),
});

const userId = () => uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" });

export const CONCEPT_STATUSES = ["unverified", "verified", "proposed", "personal"] as const;
export type ConceptStatus = (typeof CONCEPT_STATUSES)[number];

export const concepts = pgTable("concepts", {
  id: id(),
  userId: userId(),
  title: text("title").notNull(),
  shortDescription: text("short_description").notNull().default(""),
  tags: text("tags").array().notNull().default(sql`'{}'`),
  // No longer used: these became the first entries in `notes`.
  detailedNotes: text("detailed_notes").notNull().default(""),
  status: text("status").$type<ConceptStatus>().notNull().default("unverified"),
  // A Master topic is where an exploration starts. Everything else is a Child topic.
  isMaster: boolean("is_master").notNull().default(false),
  // A Rabbit Hole: saved to explore later. It stays out of every other list until it is started.
  exploreLater: boolean("explore_later").notNull().default(false),
  // The picture at the top: the id of one of its images, "dots" for its own pattern, "dots:name" for one from the set, or nothing for its newest image.
  cover: text("cover"),
  // Never shown to others, even when the rest of the brain is.
  isPrivate: boolean("is_private").notNull().default(false),
  // One of the examples someone new starts with (see lib/samples.ts). It stops being one when it is changed.
  isSample: boolean("is_sample").notNull().default(false),
  // The topic in someone else's brain that this was saved from.
  savedFromId: uuid("saved_from_id").references((): AnyPgColumn => concepts.id, { onDelete: "set null" }),
  savedAt: timestamp("saved_at", { withTimezone: true }),
  // Revision of Master topics (see lib/revision.ts): when it was last done, and how many times in a row it was remembered.
  revisedAt: timestamp("revised_at", { withTimezone: true }),
  revisions: integer("revisions").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("concepts_user").on(t.userId, t.updatedAt), index("concepts_saved_from").on(t.savedFromId)]);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

// The photo someone uses as their picture. A new one gets a new id, so phones never show an old one.
export const profilePhotos = pgTable("profile_photos", {
  id: id(),
  userId: userId().unique(),
  data: bytea("data").notNull(),
  createdAt: createdAt(),
});

// A concept's timeline: what was written about it, and when. The body is a small kind of HTML (see lib/rich-text.ts),
// and is empty for an entry with only photos.
export const notes = pgTable(
  "notes",
  {
    id: id(),
    userId: userId(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    body: text("body").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("notes_concept").on(t.conceptId), index("notes_user").on(t.userId, t.createdAt)],
);

// Photos in a concept's timeline, always JPEG. They live in their own table so lists never load them.
export const conceptImages = pgTable(
  "concept_images",
  {
    id: id(),
    userId: userId(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    noteId: uuid("note_id").references(() => notes.id, { onDelete: "cascade" }), // the entry it belongs to, or nothing for one that was only added as the cover
    data: bytea("data").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("concept_images_concept").on(t.conceptId), index("concept_images_user").on(t.userId), index("concept_images_note").on(t.noteId)],
);

export const relationships = pgTable(
  "relationships",
  {
    id: id(),
    userId: userId(),
    sourceConceptId: uuid("source_concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    targetConceptId: uuid("target_concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    relationshipType: text("relationship_type").notNull(),
    explanation: text("explanation").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [
    check("relationships_no_self_link", sql`${t.sourceConceptId} <> ${t.targetConceptId}`),
    unique("relationships_no_duplicates").on(t.sourceConceptId, t.targetConceptId, t.relationshipType),
    index("relationships_user").on(t.userId),
    index("relationships_target").on(t.targetConceptId),
  ],
);

export const explorations = pgTable("explorations", {
  id: id(),
  userId: userId(),
  title: text("title").notNull(),
  startingTopic: text("starting_topic").notNull().default(""),
  description: text("description").notNull().default(""),
  status: text("status").$type<"active" | "completed">().notNull().default("active"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const explorationConcepts = pgTable(
  "exploration_concepts",
  {
    id: id(),
    explorationId: uuid("exploration_id").notNull().references(() => explorations.id, { onDelete: "cascade" }),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    discoveryOrder: integer("discovery_order").notNull(),
    discoveryNote: text("discovery_note").notNull().default(""),
  },
  (t) => [unique("exploration_concepts_once").on(t.explorationId, t.conceptId)],
);

export const sources = pgTable("sources", {
  id: id(),
  userId: userId(),
  title: text("title").notNull(),
  url: text("url"),
  author: text("author"),
  sourceType: text("source_type").notNull().default("website"),
  publicationDate: date("publication_date"),
  notes: text("notes").notNull().default(""),
  createdAt: createdAt(),
});

export const conceptSources = pgTable(
  "concept_sources",
  {
    id: id(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id").notNull().references(() => sources.id, { onDelete: "cascade" }),
  },
  (t) => [unique("concept_sources_once").on(t.conceptId, t.sourceId)],
);

export const tags = pgTable(
  "tags",
  { id: id(), userId: userId(), name: text("name").notNull() },
  (t) => [unique("tags_name_per_user").on(t.userId, t.name)],
);

export const conceptTags = pgTable(
  "concept_tags",
  {
    id: id(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [unique("concept_tags_once").on(t.conceptId, t.tagId)],
);

export const questions = pgTable("questions", {
  id: id(),
  userId: userId(),
  conceptId: uuid("concept_id").references(() => concepts.id, { onDelete: "cascade" }),
  explorationId: uuid("exploration_id").references(() => explorations.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  status: text("status").$type<"open" | "resolved">().notNull().default("open"),
  notes: text("notes").notNull().default(""),
  createdAt: createdAt(),
});

// A note someone put in Synapse, where everyone who is signed in can read it, even when the rest of their brain is private.
// It shows the note as it is now, and goes when the note does.
export const posts = pgTable(
  "posts",
  {
    id: id(),
    userId: userId(),
    noteId: uuid("note_id").notNull().unique().references(() => notes.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("posts_newest").on(t.createdAt, t.id), index("posts_user").on(t.userId, t.createdAt)],
);

// A like or comment belongs to a topic. With a `postId` it was given in Synapse, and only shows there.
export const likes = pgTable(
  "likes",
  {
    id: id(),
    userId: userId(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [unique("likes_once").on(t.conceptId, t.userId, t.postId).nullsNotDistinct(), index("likes_post").on(t.postId)],
);

// The brains someone keeps in their orbit. `seenAt` is when they last visited, to tell what is new since then.
export const follows = pgTable(
  "follows",
  {
    id: id(),
    userId: userId(),
    followedId: uuid("followed_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    seenAt: timestamp("seen_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [unique("follows_once").on(t.userId, t.followedId), index("follows_followed").on(t.followedId)],
);

export const comments = pgTable(
  "comments",
  {
    id: id(),
    userId: userId(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("comments_concept").on(t.conceptId), index("comments_post").on(t.postId), index("comments_user").on(t.userId, t.createdAt)],
);

// Two people where one blocked the other don't see each other at all.
export const blocks = pgTable(
  "blocks",
  {
    id: id(),
    userId: userId(),
    blockedId: uuid("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [unique("blocks_once").on(t.userId, t.blockedId)],
);

// Kept with a copy of what was reported, so it can still be judged after it is changed or deleted.
export const reports = pgTable("reports", {
  id: id(),
  userId: userId(),
  kind: text("kind").$type<"person" | "topic" | "comment" | "post">().notNull(),
  targetId: uuid("target_id").notNull(),
  reason: text("reason").notNull(),
  content: text("content").notNull().default(""),
  createdAt: createdAt(),
});
