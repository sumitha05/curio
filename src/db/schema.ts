import { sql } from "drizzle-orm";
import { boolean, check, customType, date, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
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
  // Revision of Master topics (see lib/revision.ts): when it was last done, and how many times in a row it was remembered.
  revisedAt: timestamp("revised_at", { withTimezone: true }),
  revisions: integer("revisions").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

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
  (t) => [index("notes_concept").on(t.conceptId)],
);

// Photos in a concept's timeline, always JPEG. They live in their own table so lists never load them.
export const conceptImages = pgTable(
  "concept_images",
  {
    id: id(),
    userId: userId(),
    conceptId: uuid("concept_id").notNull().references(() => concepts.id, { onDelete: "cascade" }),
    noteId: uuid("note_id").references(() => notes.id, { onDelete: "cascade" }), // the entry it belongs to: set for every photo
    data: bytea("data").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("concept_images_concept").on(t.conceptId)],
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
