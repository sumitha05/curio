CREATE INDEX "concept_images_user" ON "concept_images" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "concept_images_note" ON "concept_images" USING btree ("note_id");--> statement-breakpoint
CREATE INDEX "concepts_user" ON "concepts" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "concepts_saved_from" ON "concepts" USING btree ("saved_from_id");--> statement-breakpoint
CREATE INDEX "notes_user" ON "notes" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "relationships_user" ON "relationships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "relationships_target" ON "relationships" USING btree ("target_concept_id");