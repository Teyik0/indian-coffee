ALTER TABLE "user" ADD COLUMN "is_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "user" SET "is_admin" = true WHERE "role" IN ('admin', 'editor');--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "role";
