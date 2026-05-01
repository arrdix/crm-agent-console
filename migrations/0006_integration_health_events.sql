CREATE TYPE "public"."integration_health_status" AS ENUM('success', 'failed');--> statement-breakpoint
CREATE TABLE "integration_health_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"service" varchar(80) NOT NULL,
	"operation" varchar(80) NOT NULL,
	"status" "integration_health_status" NOT NULL,
	"error_summary" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "integration_health_events" ADD CONSTRAINT "integration_health_events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "integration_health_events_org_checked_idx" ON "integration_health_events" USING btree ("organization_id","checked_at");--> statement-breakpoint
CREATE INDEX "integration_health_events_org_service_operation_idx" ON "integration_health_events" USING btree ("organization_id","service","operation");
