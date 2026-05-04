DO $$ BEGIN
 CREATE TYPE "public"."document_template_type" AS ENUM('offering_letter', 'invoice', 'promotional_letter');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "document_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"document_type" "document_template_type" NOT NULL,
	"starter_template_id" varchar(120) NOT NULL,
	"name" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document_templates" ADD COLUMN IF NOT EXISTS "starter_template_id" varchar(120);--> statement-breakpoint
ALTER TABLE "document_templates" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "document_templates"
SET "starter_template_id" = CASE
	WHEN "document_type" = 'invoice' THEN 'starter-invoice-ledger'
	WHEN "document_type" = 'promotional_letter' THEN 'starter-promo-seasonal'
	ELSE 'starter-offer-consultative'
END
WHERE "starter_template_id" IS NULL;--> statement-breakpoint
ALTER TABLE "document_templates" ALTER COLUMN "starter_template_id" SET NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document_templates" ADD CONSTRAINT "document_templates_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "document_templates_organization_id_idx" ON "document_templates" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "document_templates_organization_type_idx" ON "document_templates" USING btree ("organization_id","document_type");
