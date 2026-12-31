ALTER TABLE "concepts" ADD COLUMN "revised_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "concepts" ADD COLUMN "revisions" integer DEFAULT 0 NOT NULL;