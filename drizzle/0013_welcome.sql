ALTER TABLE "users" ADD COLUMN "welcomed_at" timestamp with time zone;--> statement-breakpoint
-- Everyone who is here already knows Curio.
UPDATE "users" SET "welcomed_at" = now();