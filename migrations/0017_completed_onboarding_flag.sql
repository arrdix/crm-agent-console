ALTER TABLE "organizations" ADD COLUMN "has_completed_onboarding" boolean DEFAULT false NOT NULL;
UPDATE "organizations" SET "has_completed_onboarding" = true WHERE "is_agent_online" = true;
