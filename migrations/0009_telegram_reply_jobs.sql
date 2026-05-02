CREATE TYPE "public"."telegram_reply_job_status" AS ENUM('pending', 'processing', 'succeeded', 'failed');--> statement-breakpoint
CREATE TABLE "telegram_reply_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"lead_id" uuid NOT NULL,
	"telegram_user_id" varchar(64) NOT NULL,
	"chat_id" varchar(64) NOT NULL,
	"status" "telegram_reply_job_status" DEFAULT 'pending' NOT NULL,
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
);
--> statement-breakpoint
ALTER TABLE "telegram_reply_jobs" ADD CONSTRAINT "telegram_reply_jobs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_reply_jobs" ADD CONSTRAINT "telegram_reply_jobs_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "telegram_reply_jobs_unique_conversation_idx" ON "telegram_reply_jobs" USING btree ("organization_id","telegram_user_id","chat_id");--> statement-breakpoint
CREATE INDEX "telegram_reply_jobs_due_idx" ON "telegram_reply_jobs" USING btree ("status","run_after");--> statement-breakpoint
CREATE INDEX "telegram_reply_jobs_lead_idx" ON "telegram_reply_jobs" USING btree ("lead_id");
