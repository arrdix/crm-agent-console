CREATE TYPE "public"."messaging_platform" AS ENUM('telegram', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."messaging_connection_status" AS ENUM('disconnected', 'connecting', 'waiting_for_scan', 'connected', 'failed');--> statement-breakpoint
CREATE TYPE "public"."message_reply_job_status" AS ENUM('pending', 'processing', 'succeeded', 'failed');--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "telegram_bot_token" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "telegram_webhook_secret" DROP NOT NULL;--> statement-breakpoint
CREATE TABLE "messaging_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"platform" "messaging_platform" NOT NULL,
	"status" "messaging_connection_status" DEFAULT 'disconnected' NOT NULL,
	"display_name" varchar(160),
	"external_id" varchar(160),
	"credentials" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"connected_at" timestamp with time zone,
	"last_status_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "messaging_connections" ADD CONSTRAINT "messaging_connections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "messaging_connections_org_platform_unique" ON "messaging_connections" USING btree ("organization_id","platform");--> statement-breakpoint
CREATE INDEX "messaging_connections_platform_external_idx" ON "messaging_connections" USING btree ("platform","external_id");--> statement-breakpoint
CREATE INDEX "messaging_connections_organization_id_idx" ON "messaging_connections" USING btree ("organization_id");--> statement-breakpoint
INSERT INTO "messaging_connections" (
	"organization_id",
	"platform",
	"status",
	"display_name",
	"external_id",
	"credentials",
	"config",
	"metadata",
	"connected_at",
	"last_status_at"
)
SELECT
	"id",
	'telegram'::"messaging_platform",
	'connected'::"messaging_connection_status",
	'Telegram bot',
	NULL,
	jsonb_build_object('botToken', "telegram_bot_token"),
	jsonb_build_object('webhookSecret', "telegram_webhook_secret"),
	'{"migratedFromOrganizationColumns": true}'::jsonb,
	now(),
	now()
FROM "organizations"
WHERE coalesce("telegram_bot_token", '') <> ''
  AND coalesce("telegram_webhook_secret", '') <> ''
ON CONFLICT DO NOTHING;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "platform" "messaging_platform" DEFAULT 'telegram' NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "external_contact_id" varchar(160);--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "external_chat_id" varchar(160);--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "display_name" varchar(160);--> statement-breakpoint
UPDATE "leads"
SET
	"external_contact_id" = "telegram_user_id",
	"external_chat_id" = "telegram_user_id",
	"display_name" = "name"
WHERE "external_contact_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "leads_org_platform_contact_unique" ON "leads" USING btree ("organization_id","platform","external_contact_id");--> statement-breakpoint
CREATE INDEX "leads_org_platform_idx" ON "leads" USING btree ("organization_id","platform");--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "platform" "messaging_platform" DEFAULT 'telegram' NOT NULL;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "external_message_id" varchar(200);--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "external_chat_id" varchar(160);--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "message_type" varchar(80) DEFAULT 'text' NOT NULL;--> statement-breakpoint
UPDATE "messages"
SET
	"external_message_id" = CASE
		WHEN "metadata" ? 'telegramMessageId' THEN 'telegram:' || ("metadata"->>'telegramMessageId')
		ELSE NULL
	END,
	"external_chat_id" = "metadata"->>'chatId',
	"message_type" = coalesce("metadata"->>'messageType', 'text')
WHERE "platform" = 'telegram';--> statement-breakpoint
CREATE UNIQUE INDEX "messages_org_platform_external_message_unique" ON "messages" USING btree ("organization_id","platform","external_message_id");--> statement-breakpoint
CREATE INDEX "messages_org_platform_chat_idx" ON "messages" USING btree ("organization_id","platform","external_chat_id");--> statement-breakpoint
CREATE TABLE "message_reply_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"lead_id" uuid NOT NULL,
	"pipeline_run_id" uuid,
	"platform" "messaging_platform" NOT NULL,
	"external_contact_id" varchar(160) NOT NULL,
	"external_chat_id" varchar(160) NOT NULL,
	"status" "message_reply_job_status" DEFAULT 'pending' NOT NULL,
	"run_after" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"locked_version" integer,
	"locked_at" timestamp with time zone,
	"locked_by" varchar(120),
	"processed_until" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "message_reply_jobs" ADD CONSTRAINT "message_reply_jobs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_reply_jobs" ADD CONSTRAINT "message_reply_jobs_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_reply_jobs" ADD CONSTRAINT "message_reply_jobs_pipeline_run_id_pipeline_runs_id_fk" FOREIGN KEY ("pipeline_run_id") REFERENCES "public"."pipeline_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "message_reply_jobs_unique_conversation_idx" ON "message_reply_jobs" USING btree ("organization_id","platform","external_contact_id","external_chat_id");--> statement-breakpoint
CREATE INDEX "message_reply_jobs_due_idx" ON "message_reply_jobs" USING btree ("status","run_after");--> statement-breakpoint
CREATE INDEX "message_reply_jobs_lead_idx" ON "message_reply_jobs" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "message_reply_jobs_pipeline_run_idx" ON "message_reply_jobs" USING btree ("pipeline_run_id");--> statement-breakpoint
INSERT INTO "message_reply_jobs" (
	"id",
	"organization_id",
	"lead_id",
	"pipeline_run_id",
	"platform",
	"external_contact_id",
	"external_chat_id",
	"status",
	"run_after",
	"version",
	"locked_version",
	"locked_at",
	"locked_by",
	"processed_until",
	"attempts",
	"last_error_summary",
	"created_at",
	"updated_at"
)
SELECT
	"id",
	"organization_id",
	"lead_id",
	"pipeline_run_id",
	'telegram'::"messaging_platform",
	"telegram_user_id",
	"chat_id",
	"status"::text::"message_reply_job_status",
	"run_after",
	"version",
	"locked_version",
	"locked_at",
	"locked_by",
	"processed_until",
	"attempts",
	"last_error_summary",
	"created_at",
	"updated_at"
FROM "telegram_reply_jobs"
ON CONFLICT DO NOTHING;
