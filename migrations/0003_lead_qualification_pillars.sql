ALTER TABLE "leads" ADD COLUMN "qualification_summary" jsonb DEFAULT '{
  "intent": {"state": "unknown", "value": null, "evidence": null, "updatedAt": null},
  "budget": {"state": "unknown", "value": null, "evidence": null, "updatedAt": null},
  "timeline": {"state": "unknown", "value": null, "evidence": null, "updatedAt": null},
  "authority": {"state": "unknown", "value": null, "evidence": null, "updatedAt": null},
  "unlockedPillars": 0,
  "lastEvaluationReason": "No qualification information has been established yet."
}'::jsonb NOT NULL;--> statement-breakpoint

UPDATE "leads"
SET "qualification_summary" = CASE
  WHEN "qualification_status"::text = 'disqualified' THEN jsonb_build_object(
    'intent', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'budget', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'timeline', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'authority', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'unlockedPillars', 0,
    'lastEvaluationReason', 'Migrated from legacy disqualified status.',
    'legacyStatus', 'disqualified'
  )
  ELSE jsonb_build_object(
    'intent', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'budget', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'timeline', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'authority', jsonb_build_object('state', 'unknown', 'value', null, 'evidence', null, 'updatedAt', null),
    'unlockedPillars', 0,
    'lastEvaluationReason', 'Migrated from legacy qualification status.'
  )
END;--> statement-breakpoint

ALTER TABLE "leads" ALTER COLUMN "qualification_status" DROP DEFAULT;--> statement-breakpoint
ALTER TYPE "public"."qualification_status" RENAME TO "qualification_status_old";--> statement-breakpoint
CREATE TYPE "public"."qualification_status" AS ENUM('new', 'cold', 'medium_intent', 'high_intent', 'closing');--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "qualification_status" TYPE "public"."qualification_status" USING (
  CASE "qualification_status"::text
    WHEN 'new' THEN 'new'
    WHEN 'qualifying' THEN 'medium_intent'
    WHEN 'qualified' THEN 'high_intent'
    WHEN 'handoff' THEN 'high_intent'
    WHEN 'disqualified' THEN 'cold'
    ELSE 'new'
  END
)::"public"."qualification_status";--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "qualification_status" SET DEFAULT 'new';--> statement-breakpoint
DROP TYPE "public"."qualification_status_old";--> statement-breakpoint

UPDATE "leads"
SET "intent_score" = CASE "qualification_status"::text
  WHEN 'new' THEN 0
  WHEN 'cold' THEN LEAST(95, GREATEST("intent_score", 10))
  WHEN 'medium_intent' THEN LEAST(95, GREATEST("intent_score", 50))
  WHEN 'high_intent' THEN LEAST(95, GREATEST("intent_score", 80))
  WHEN 'closing' THEN 100
  ELSE 0
END;--> statement-breakpoint
