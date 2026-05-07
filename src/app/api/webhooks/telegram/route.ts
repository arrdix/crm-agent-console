import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { recordIncomingMessage } from "@/lib/ai/pipeline";
import {
  loadPipelineRun,
  recordCompletedStep,
  recordRunningStep,
  startPipelineRun,
} from "@/lib/ai/pipeline-trace";
import {
  AGENT_REPLY_DEBOUNCE_MS,
  enqueueMessageReplyJob,
  findReusablePendingMessageReplyPipelineRunId,
} from "@/lib/ai/reply-debounce";
import { publishMessageNotification, publishTraceRunNotification } from "@/lib/pusher";
import type { PipelineTraceRunView } from "@/lib/pipeline-traces";

export const runtime = "nodejs";

const telegramUserSchema = z.object({
  id: z.number(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  username: z.string().optional(),
});

const telegramUpdateSchema = z.object({
  update_id: z.number(),
  message: z
    .object({
      message_id: z.number(),
      text: z.string().optional(),
      chat: z.object({
        id: z.number(),
      }),
      from: telegramUserSchema.optional(),
    })
    .optional(),
});

function displayNameFromTelegramUser(user: z.infer<typeof telegramUserSchema> | undefined) {
  if (!user) {
    return null;
  }

  const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();

  return name || user.username || null;
}

function errorCode(error: unknown) {
  if (error && typeof error === "object" && "code" in error) {
    return error.code;
  }

  return null;
}

function isDatabaseConnectivityError(error: unknown) {
  const code = errorCode(error);

  if (code === "ETIMEDOUT" || code === "ECONNRESET" || code === "CONNECT_TIMEOUT") {
    return true;
  }

  if (error && typeof error === "object" && "cause" in error) {
    return isDatabaseConnectivityError(error.cause);
  }

  return false;
}

function leadLabel(name: string | null, telegramUserId: string) {
  return name?.trim() || `Telegram user ${telegramUserId}`;
}

export async function POST(request: NextRequest) {
  try {
    const secret = request.headers.get("x-telegram-bot-api-secret-token");

    if (!secret) {
      return Response.json({ ok: false, error: "Missing Telegram webhook secret." }, { status: 401 });
    }

    const db = requireDb();
    const [organization] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.telegramWebhookSecret, secret))
      .limit(1);

    if (!organization) {
      return Response.json({ ok: false, error: "Invalid Telegram webhook secret." }, { status: 401 });
    }

    if (!organization.isAgentOnline) {
      return Response.json({ ok: true, ignored: true, agentOnline: false });
    }

    const update = telegramUpdateSchema.parse(await request.json());
    const message = update.message;
    const text = message?.text?.trim();
    const chatId = message?.chat.id;
    const telegramUserId = message?.from?.id?.toString();

    if (!message || !text || !chatId || !telegramUserId) {
      return Response.json({ ok: true, ignored: true });
    }

    const displayName = displayNameFromTelegramUser(message.from);
    const recorded = await recordIncomingMessage({
      organization,
      platform: "telegram",
      externalMessageId: `telegram:${message.message_id}`,
      externalContactId: telegramUserId,
      externalChatId: chatId.toString(),
      telegramUserId,
      displayName,
      messageText: text,
      telegramMessageId: message.message_id,
      chatId,
      messageType: "text",
      providerMetadata: {
        updateId: update.update_id,
      },
    });

    if (!recorded.wasNewMessage) {
      return Response.json({ ok: true, duplicate: true });
    }

    const reusablePipelineRunId = await findReusablePendingMessageReplyPipelineRunId({
      organizationId: organization.id,
      platform: "telegram",
      externalContactId: telegramUserId,
      externalChatId: chatId.toString(),
    });
    const inputSummary = "Inbound message received; waiting for nearby follow-ups.";
    const traceRun =
      (await loadPipelineRun({
        id: reusablePipelineRunId,
        organizationId: organization.id,
        leadId: recorded.leadId,
      })) ??
      (await startPipelineRun({
        organizationId: organization.id,
        leadId: recorded.leadId,
        trigger: "message_reply",
        inputSummary,
      }));

    await recordCompletedStep(traceRun, "message_received", {
      startedAt: new Date(recorded.notification.createdAt),
      completedAt: new Date(recorded.notification.createdAt),
      metadata: {
        messageCount: 1,
        characterCount: text.length,
        platform: "telegram",
        externalContactId: telegramUserId,
      },
    });

    if (!reusablePipelineRunId) {
      await recordRunningStep(traceRun, "debounce_wait", {
        startedAt: new Date(recorded.notification.createdAt),
        metadata: {
          configuredWaitMs: AGENT_REPLY_DEBOUNCE_MS,
        },
      });
    }

    const enqueuedJob = await enqueueMessageReplyJob({
      organizationId: organization.id,
      leadId: recorded.leadId,
      pipelineRunId: traceRun?.id ?? null,
      platform: "telegram",
      externalContactId: telegramUserId,
      externalChatId: chatId.toString(),
    });

    const traceNotification: PipelineTraceRunView | null =
      traceRun && enqueuedJob.pipelineRunId === traceRun.id && !reusablePipelineRunId
        ? {
            id: traceRun.id,
            leadId: recorded.leadId,
            leadName: leadLabel(recorded.notification.leadName, telegramUserId),
            trigger: "message_reply",
            status: "running",
            durationMs: null,
            inputSummary,
            outputSummary: null,
            errorSummary: null,
            startedAt: traceRun.startedAt.toISOString(),
            completedAt: null,
            steps: [],
          }
        : null;

    await Promise.all([
      publishMessageNotification(organization.id, recorded.notification).catch((error) => {
        console.error("Failed to publish message notification", error);
      }),
      traceNotification
        ? publishTraceRunNotification(organization.id, traceNotification).catch((error) => {
            console.error("Failed to publish trace notification", error);
          })
        : Promise.resolve(),
    ]);

    return Response.json({ ok: true, queued: true });
  } catch (error) {
    console.error("Telegram webhook failed", error);

    if (isDatabaseConnectivityError(error)) {
      return Response.json(
        {
          ok: false,
          error: "Database connection is temporarily unavailable.",
        },
        { status: 503 },
      );
    }

    return Response.json(
      {
        ok: false,
        error: "Telegram webhook failed.",
      },
      { status: 500 },
    );
  }
}
