CREATE TYPE "public"."pipeline_run_status" AS ENUM('running', 'success', 'failed', 'dropped');--> statement-breakpoint
CREATE TYPE "public"."pipeline_step_status" AS ENUM('running', 'success', 'failed', 'skipped');--> statement-breakpoint
CREATE TABLE "pipeline_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"lead_id" uuid,
	"trigger" varchar(40) NOT NULL,
	"status" "pipeline_run_status" DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"duration_ms" integer,
	"input_summary" text,
	"output_summary" text,
	"error_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pipeline_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"lead_id" uuid,
	"step_name" varchar(80) NOT NULL,
	"status" "pipeline_step_status" DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"duration_ms" integer,
	"model" varchar(120),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"error_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pipeline_runs" ADD CONSTRAINT "pipeline_runs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pipeline_runs" ADD CONSTRAINT "pipeline_runs_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pipeline_steps" ADD CONSTRAINT "pipeline_steps_run_id_pipeline_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."pipeline_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pipeline_steps" ADD CONSTRAINT "pipeline_steps_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pipeline_steps" ADD CONSTRAINT "pipeline_steps_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pipeline_runs_organization_created_idx" ON "pipeline_runs" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "pipeline_runs_lead_created_idx" ON "pipeline_runs" USING btree ("lead_id","created_at");--> statement-breakpoint
CREATE INDEX "pipeline_steps_run_id_idx" ON "pipeline_steps" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "pipeline_steps_organization_created_idx" ON "pipeline_steps" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "pipeline_steps_lead_created_idx" ON "pipeline_steps" USING btree ("lead_id","created_at");