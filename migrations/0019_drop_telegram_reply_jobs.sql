DO $$
BEGIN
  IF to_regclass('public.telegram_reply_jobs') IS NOT NULL THEN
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
  END IF;
END $$;--> statement-breakpoint

DO $$
DECLARE
  legacy_job record;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.schemata
    WHERE schema_name = 'cron'
  ) THEN
    FOR legacy_job IN
      SELECT jobid, schedule, command
      FROM cron.job
      WHERE command LIKE '%/api/jobs/telegram-replies%'
    LOOP
      PERFORM cron.unschedule(legacy_job.jobid);
      PERFORM cron.schedule(
        'message-reply-worker',
        legacy_job.schedule,
        replace(
          replace(legacy_job.command, '/api/jobs/telegram-replies', '/api/jobs/message-replies'),
          'timeout_milliseconds := 5000',
          'timeout_milliseconds := 300000'
        )
      );
    END LOOP;
  END IF;
EXCEPTION
  WHEN insufficient_privilege OR undefined_table THEN
    NULL;
END $$;--> statement-breakpoint

DROP TABLE IF EXISTS "telegram_reply_jobs";--> statement-breakpoint
DROP TYPE IF EXISTS "telegram_reply_job_status";
