CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "concept_images" ADD COLUMN "note_id" uuid;--> statement-breakpoint
ALTER TABLE "concepts" ADD COLUMN "tags" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notes_concept" ON "notes" USING btree ("concept_id");--> statement-breakpoint
ALTER TABLE "concept_images" ADD CONSTRAINT "concept_images_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- What was in "Detailed notes" becomes each topic's first timeline entry.
INSERT INTO "notes" ("user_id", "concept_id", "body", "created_at", "updated_at")
SELECT "user_id", "id", replace('<p>' || regexp_replace(replace(replace(replace("detailed_notes", '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), E'\r?\n', '</p><p>', 'g') || '</p>', '<p></p>', '<br>'), "created_at", "updated_at"
FROM "concepts" WHERE trim("detailed_notes") <> '';--> statement-breakpoint
-- Photos added in the same hour become one entry.
INSERT INTO "notes" ("user_id", "concept_id", "created_at", "updated_at")
SELECT "user_id", "concept_id", min("created_at"), min("created_at") FROM "concept_images" GROUP BY "user_id", "concept_id", date_trunc('hour', "created_at");--> statement-breakpoint
UPDATE "concept_images" SET "note_id" = "notes"."id" FROM "notes"
WHERE "notes"."body" = '' AND "notes"."concept_id" = "concept_images"."concept_id" AND date_trunc('hour', "notes"."created_at") = date_trunc('hour', "concept_images"."created_at");
