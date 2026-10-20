ALTER TABLE "special_hours" ADD COLUMN "kind" text;--> statement-breakpoint
ALTER TABLE "special_hours" ADD COLUMN "ranges" jsonb;--> statement-breakpoint
UPDATE "special_hours" AS exception SET
  "kind" = CASE
    WHEN exception."is_closed" OR exception."opens_at" IS NULL OR exception."closes_at" IS NULL THEN 'CLOSED'
    WHEN EXISTS (
      SELECT 1 FROM "opening_hours" AS weekly
      WHERE weekly."day_of_week" = EXTRACT(ISODOW FROM exception."day")
        AND weekly."is_closed" = false
    ) THEN 'MODIFIED'
    ELSE 'OPENING'
  END,
  "ranges" = CASE
    WHEN exception."is_closed" OR exception."opens_at" IS NULL OR exception."closes_at" IS NULL THEN '[]'::jsonb
    ELSE jsonb_build_array(jsonb_build_object('opensAt', to_char(exception."opens_at", 'HH24:MI'), 'closesAt', to_char(exception."closes_at", 'HH24:MI')))
  END;--> statement-breakpoint
ALTER TABLE "special_hours" ALTER COLUMN "kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "special_hours" ALTER COLUMN "ranges" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "special_hours" DROP COLUMN "closes_at";--> statement-breakpoint
ALTER TABLE "special_hours" DROP COLUMN "is_closed";--> statement-breakpoint
ALTER TABLE "special_hours" DROP COLUMN "opens_at";
