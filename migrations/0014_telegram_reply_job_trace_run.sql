ALTER TABLE "telegram_reply_jobs" ADD COLUMN "pipeline_run_id" uuid;--> statement-breakpoint
ALTER TABLE "telegram_reply_jobs" ADD CONSTRAINT "telegram_reply_jobs_pipeline_run_id_pipeline_runs_id_fk" FOREIGN KEY ("pipeline_run_id") REFERENCES "public"."pipeline_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "telegram_reply_jobs_pipeline_run_idx" ON "telegram_reply_jobs" USING btree ("pipeline_run_id");
