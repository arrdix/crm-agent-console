CREATE TYPE "public"."knowledge_type" AS ENUM('product', 'company', 'active_promo');--> statement-breakpoint
ALTER TABLE "knowledge_vault" ADD COLUMN "knowledge_type" "knowledge_type" DEFAULT 'product' NOT NULL;--> statement-breakpoint
CREATE INDEX "knowledge_vault_organization_type_idx" ON "knowledge_vault" USING btree ("organization_id","knowledge_type");