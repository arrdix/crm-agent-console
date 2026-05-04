import "server-only";

import { and, desc, eq, gt, lte, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireDb } from "@/db/require-db";
import { leads, messages, organizations, telegramReplyJobs } from "@/db/schema";
import { generateAgentReply, type PipelineResult } from "@/lib/ai/pipeline";
import {
  finishPipelineRun,
  finishLatestRunningStep,
  loadPipelineRun,
  recordCompletedStep,
  startPipelineRun,
  traceStep,
  updatePipelineRunStart,
  type PipelineTraceRun,
} from "@/lib/ai/pipeline-trace";
import { buildOfferingDataFromDraft, generateOfferingPdf } from "@/lib/pdf/offering";
import { sendTelegramDocument, sendTelegramMessage } from "@/lib/telegram";

export const AGENT_REPLY_DEBOUNCE_MS = 1 * 60 * 1000;
export const TELEGRAM_REPLY_JOB_STALE_MS = 15 * 60 * 1000;

type TelegramReplyJobClaim = {
  id: string;
  organizationId: string;
  leadId: string;
  pipelineRunId: string | null;
  telegramUserId: string;
  chatId: string;
  version: number;
  lockedVersion: number;
  lockedAt: Date;
  processedUntil: Date | null;
};

type PendingReplyBatch = {
  organization: typeof organizations.$inferSelect;
  lead: typeof leads.$inferSelect;
  messages: string[];
  queryText: string;
  firstMessageAt: Date;
  lastMessageAt: Date;
};

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function summarizeError(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "Unknown error.";

  return message.length > 500 ? `${message.slice(0, 499)}…` : message;
}

function normalizeTimestamp(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function normalizeNullableTimestamp(value: Date | string | null): Date | null {
  return value ? normalizeTimestamp(value) : null;
}

async function loadPendingReplyBatch(job: TelegramReplyJobClaim): Promise<PendingReplyBatch | null> {
  const db = requireDb();
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, job.organizationId))
    .limit(1);

  if (!organization) {
    throw new Error("Organization not found for reply job.");
  }

  const [lead] = await db
    .select()
    .from(leads)
    .where(
      and(
        eq(leads.id, job.leadId),
        eq(leads.organizationId, job.organizationId),
        eq(leads.telegramUserId, job.telegramUserId),
      ),
    )
    .limit(1);

  if (!lead) {
    throw new Error("Lead not found for reply job.");
  }

  const chatCondition = sql`${messages.metadata}->>'chatId' = ${job.chatId}`;
  let lowerBound = job.processedUntil;

  if (!lowerBound) {
    const [latestAiMessage] = await db
      .select({ createdAt: messages.createdAt })
      .from(messages)
      .where(and(eq(messages.organizationId, job.organizationId), eq(messages.leadId, job.leadId), eq(messages.sender, "ai")))
      .orderBy(desc(messages.createdAt))
      .limit(1);

    lowerBound = latestAiMessage?.createdAt ?? null;
  }

  const conditions = [
    eq(messages.organizationId, job.organizationId),
    eq(messages.leadId, job.leadId),
    eq(messages.sender, "user" as const),
    chatCondition,
    lte(messages.createdAt, job.lockedAt),
  ];

  if (lowerBound) {
    conditions.push(gt(messages.createdAt, lowerBound));
  }

  const pendingMessages = await db
    .select({ content: messages.content, createdAt: messages.createdAt })
    .from(messages)
    .where(and(...conditions))
    .orderBy(messages.createdAt);

  if (pendingMessages.length === 0) {
    return null;
  }

  const messageTexts = pendingMessages.map((message) => message.content);

  return {
    organization,
    lead,
    messages: messageTexts,
    queryText: messageTexts.join("\n"),
    firstMessageAt: pendingMessages[0].createdAt,
    lastMessageAt: pendingMessages[pendingMessages.length - 1].createdAt,
  };
}

async function sendReplyMessages(input: {
  organization: typeof organizations.$inferSelect;
  chatId: number;
  replyMessages: string[];
}) {
  for (let index = 0; index < input.replyMessages.length; index += 1) {
    const sentMessage = await sendTelegramMessage(input.organization.telegramBotToken, input.chatId, input.replyMessages[index]);

    if (!sentMessage) {
      throw new Error("Telegram sendMessage returned false.");
    }

    if (index < input.replyMessages.length - 1) {
      await wait(600);
    }
  }
}

export async function enqueueTelegramReplyJob(input: {
  organizationId: string;
  leadId: string;
  pipelineRunId: string | null;
  telegramUserId: string;
  chatId: number;
}): Promise<{ pipelineRunId: string | null }> {
  const runAfter = new Date(Date.now() + AGENT_REPLY_DEBOUNCE_MS);

  const [job] = await requireDb()
    .insert(telegramReplyJobs)
    .values({
      organizationId: input.organizationId,
      leadId: input.leadId,
      pipelineRunId: input.pipelineRunId,
      telegramUserId: input.telegramUserId,
      chatId: input.chatId.toString(),
      status: "pending",
      runAfter,
    })
    .onConflictDoUpdate({
      target: [telegramReplyJobs.organizationId, telegramReplyJobs.telegramUserId, telegramReplyJobs.chatId],
      set: {
        leadId: input.leadId,
        pipelineRunId: sql`
          case
            when ${telegramReplyJobs.status} = 'pending'
              and ${telegramReplyJobs.pipelineRunId} is not null
              then ${telegramReplyJobs.pipelineRunId}
            else ${input.pipelineRunId}::uuid
          end
        `,
        runAfter,
        status: sql`case when ${telegramReplyJobs.status} = 'processing' then ${telegramReplyJobs.status} else 'pending'::telegram_reply_job_status end`,
        version: sql`${telegramReplyJobs.version} + 1`,
        lastErrorSummary: null,
        updatedAt: sql`now()`,
      },
    })
    .returning({ pipelineRunId: telegramReplyJobs.pipelineRunId });

  return { pipelineRunId: job?.pipelineRunId ?? null };
}

export async function findReusablePendingTelegramReplyPipelineRunId(input: {
  organizationId: string;
  telegramUserId: string;
  chatId: number;
}): Promise<string | null> {
  const [job] = await requireDb()
    .select({ pipelineRunId: telegramReplyJobs.pipelineRunId })
    .from(telegramReplyJobs)
    .where(
      and(
        eq(telegramReplyJobs.organizationId, input.organizationId),
        eq(telegramReplyJobs.telegramUserId, input.telegramUserId),
        eq(telegramReplyJobs.chatId, input.chatId.toString()),
        eq(telegramReplyJobs.status, "pending"),
      ),
    )
    .limit(1);

  return job?.pipelineRunId ?? null;
}

export async function markStaleTelegramReplyJobsFailed() {
  const staleBefore = new Date(Date.now() - TELEGRAM_REPLY_JOB_STALE_MS).toISOString();

  await requireDb().execute(sql`
    update telegram_reply_jobs
    set
      status = case
        when version > coalesce(locked_version, 0) then 'pending'::telegram_reply_job_status
        else 'failed'::telegram_reply_job_status
      end,
      locked_at = null,
      locked_by = null,
      last_error_summary = case
        when version > coalesce(locked_version, 0) then null
        else 'Reply job exceeded the processing timeout.'
      end,
      updated_at = now()
    where status = 'processing'
      and locked_at <= ${staleBefore}::timestamptz
  `);
}

export async function claimDueTelegramReplyJob(): Promise<TelegramReplyJobClaim | null> {
  const workerId = `next-worker-${process.pid}-${randomUUID()}`;
  const rows = await requireDb().execute<TelegramReplyJobClaim>(sql`
    with candidate as (
      select id
      from telegram_reply_jobs
      where (
          status = 'pending'
          or (
            status = 'failed'
            and version > coalesce(locked_version, 0)
          )
        )
        and run_after <= now()
      order by run_after asc, created_at asc
      for update skip locked
      limit 1
    )
    update telegram_reply_jobs
    set
      status = 'processing',
      locked_version = version,
      locked_at = now(),
      locked_by = ${workerId},
      attempts = attempts + 1,
      updated_at = now()
    from candidate
    where telegram_reply_jobs.id = candidate.id
    returning
      telegram_reply_jobs.id,
      telegram_reply_jobs.organization_id as "organizationId",
      telegram_reply_jobs.lead_id as "leadId",
      telegram_reply_jobs.pipeline_run_id as "pipelineRunId",
      telegram_reply_jobs.telegram_user_id as "telegramUserId",
      telegram_reply_jobs.chat_id as "chatId",
      telegram_reply_jobs.version,
      telegram_reply_jobs.locked_version as "lockedVersion",
      telegram_reply_jobs.locked_at as "lockedAt",
      telegram_reply_jobs.processed_until as "processedUntil"
  `);

  const row = rows[0];

  if (!row) {
    return null;
  }

  return {
    ...row,
    lockedAt: normalizeTimestamp(row.lockedAt),
    processedUntil: normalizeNullableTimestamp(row.processedUntil),
  };
}

async function finishTelegramReplyJob(job: TelegramReplyJobClaim, status: "succeeded" | "failed", errorSummary?: string) {
  if (status === "succeeded") {
    await requireDb().execute(sql`
      update telegram_reply_jobs
      set
        status = case
          when version > coalesce(locked_version, 0) then 'pending'::telegram_reply_job_status
          else 'succeeded'::telegram_reply_job_status
        end,
        processed_until = locked_at,
        locked_at = null,
        locked_by = null,
        last_error_summary = null,
        updated_at = now()
      where id = ${job.id}
    `);

    return;
  }

  await requireDb().execute(sql`
    update telegram_reply_jobs
    set
      status = case
        when version > coalesce(locked_version, 0) then 'pending'::telegram_reply_job_status
        else 'failed'::telegram_reply_job_status
      end,
      processed_until = case
        when version > coalesce(locked_version, 0) then locked_at
        else processed_until
      end,
      locked_at = null,
      locked_by = null,
      last_error_summary = ${errorSummary ?? "Reply job failed."},
      updated_at = now()
    where id = ${job.id}
  `);
}

async function handleOfferingPdf(input: {
  organization: typeof organizations.$inferSelect;
  leadId: string;
  chatId: number;
  result: PipelineResult;
  traceRun: PipelineTraceRun | null;
}) {
  if (input.result.offerAction?.type !== "generate_pdf") {
    return;
  }

  const offerAction = input.result.offerAction;

  try {
    const pdfResult = await traceStep(
      input.traceRun,
      "offer_pdf_generation",
      {
        metadata: {
          offerActionType: offerAction.type,
          itemCount: offerAction.offerData.items.length,
        },
      },
      async () => {
        const offeringData = buildOfferingDataFromDraft(offerAction.offerData);
        const { filename, pdfBuffer } = await generateOfferingPdf(offeringData);
        const sentDocument = await sendTelegramDocument(
          input.organization.telegramBotToken,
          input.chatId,
          pdfBuffer,
          filename,
          "Berikut surat penawaran produknya.",
        );

        if (!sentDocument) {
          throw new Error("Telegram sendDocument returned false.");
        }

        return { filename, offerId: offeringData.meta.offerId };
      },
    );

    await requireDb().insert(messages).values({
      leadId: input.leadId,
      organizationId: input.organization.id,
      content: `Offering PDF sent: ${pdfResult.filename}`,
      sender: "ai",
      metadata: {
        action: "generate_offering_pdf",
        filename: pdfResult.filename,
        offerId: pdfResult.offerId,
      },
    });
  } catch (error) {
    console.error("Offering PDF action failed", error);

    await sendTelegramMessage(
      input.organization.telegramBotToken,
      input.chatId,
      "Maaf kak, surat penawarannya belum bisa dibuat karena ada kendala teknis. Saya bantu ulang sebentar lagi ya.",
    );

    await finishPipelineRun(input.traceRun, {
      status: "failed",
      outputSummary: `Generated ${input.result.replyMessages?.length ?? 0} reply message(s), but offering PDF failed.`,
      errorSummary: summarizeError(error),
    });

    throw error;
  }
}

export async function processTelegramReplyJob(job: TelegramReplyJobClaim) {
  const existingTraceRun = await loadPipelineRun({
    id: job.pipelineRunId,
    organizationId: job.organizationId,
    leadId: job.leadId,
  });
  const traceRun =
    existingTraceRun ??
    (await startPipelineRun({
      organizationId: job.organizationId,
      leadId: job.leadId,
      trigger: "telegram_reply",
      inputSummary: "Telegram reply job claimed; loading unanswered messages.",
    }));

  await recordCompletedStep(traceRun, "reply_job_claim", {
    startedAt: job.lockedAt,
    completedAt: job.lockedAt,
    metadata: {
      jobId: job.id,
      version: job.version,
      lockedVersion: job.lockedVersion,
    },
  });

  let batch: PendingReplyBatch | null;

  try {
    batch = await traceStep(
      traceRun,
      "reply_job_load",
      {
        metadata: {
          chatId: job.chatId,
        },
      },
      () => loadPendingReplyBatch(job),
    );
  } catch (error) {
    await finishPipelineRun(traceRun, {
      status: "failed",
      errorSummary: summarizeError(error),
    });
    await finishTelegramReplyJob(job, "failed", summarizeError(error));

    throw error;
  }

  if (!batch) {
    await finishPipelineRun(traceRun, {
      status: "success",
      outputSummary: "No unanswered user messages.",
    });
    await finishTelegramReplyJob(job, "succeeded");

    return { processed: false, reason: "No unanswered user messages." };
  }

  const chatId = Number(job.chatId);
  await updatePipelineRunStart(
    traceRun,
    batch.firstMessageAt,
    `${batch.messages.length} inbound message(s), ${batch.queryText.length} characters`,
  );
  if (!existingTraceRun) {
    await recordCompletedStep(traceRun, "message_received", {
      startedAt: batch.firstMessageAt,
      completedAt: batch.lastMessageAt,
      metadata: {
        messageCount: batch.messages.length,
        characterCount: batch.queryText.length,
        telegramUserId: job.telegramUserId,
      },
    });
  }
  const finishedDebounceStep = await finishLatestRunningStep(traceRun, "debounce_wait", {
    completedAt: job.lockedAt,
    metadata: {
      configuredWaitMs: AGENT_REPLY_DEBOUNCE_MS,
    },
  });

  if (!finishedDebounceStep) {
    await recordCompletedStep(traceRun, "debounce_wait", {
      startedAt: batch.lastMessageAt,
      completedAt: job.lockedAt,
      metadata: {
        configuredWaitMs: AGENT_REPLY_DEBOUNCE_MS,
      },
    });
  }
  let result: PipelineResult;

  try {
    result = await generateAgentReply({
      organization: batch.organization,
      leadId: batch.lead.id,
      displayName: batch.lead.name,
      queryText: batch.queryText,
      traceRun,
    });
  } catch (error) {
    await finishPipelineRun(traceRun, {
      status: "failed",
      errorSummary: summarizeError(error),
    });
    await finishTelegramReplyJob(job, "failed", summarizeError(error));

    throw error;
  }

  if (result.dropped) {
    await finishPipelineRun(traceRun, {
      status: "dropped",
      outputSummary: result.reason ?? "Message dropped by spam check.",
    });
    await finishTelegramReplyJob(job, "succeeded");

    return { processed: true, status: "dropped" };
  }

  if (result.replyMessages?.length) {
    const replyMessages = result.replyMessages;

    try {
      await traceStep(
        traceRun,
        "telegram_send",
        {
          metadata: {
            replyMessageCount: replyMessages.length,
          },
        },
        () =>
          sendReplyMessages({
            organization: batch.organization,
            chatId,
            replyMessages,
          }),
      );
    } catch (error) {
      await finishPipelineRun(traceRun, {
        status: "failed",
        outputSummary: `Generated ${replyMessages.length} reply message(s), but Telegram send failed.`,
        errorSummary: summarizeError(error),
      });
      await finishTelegramReplyJob(job, "failed", summarizeError(error));

      throw error;
    }
  }

  try {
    await handleOfferingPdf({
      organization: batch.organization,
      leadId: batch.lead.id,
      chatId,
      result,
      traceRun,
    });
  } catch (error) {
    await finishTelegramReplyJob(job, "failed", summarizeError(error));

    throw error;
  }

  await finishPipelineRun(traceRun, {
    status: "success",
    outputSummary: `Generated ${result.replyMessages?.length ?? 0} reply message(s); offer action ${result.offerAction?.type ?? "none"}.`,
  });
  await finishTelegramReplyJob(job, "succeeded");

  return { processed: true, status: "success" };
}

export async function processNextDueTelegramReplyJob() {
  await markStaleTelegramReplyJobsFailed();

  const job = await claimDueTelegramReplyJob();

  if (!job) {
    return { processed: false, reason: "No due jobs." };
  }

  return processTelegramReplyJob(job);
}
