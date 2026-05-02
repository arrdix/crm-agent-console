import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { recordIncomingMessage } from "@/lib/ai/pipeline";
import { enqueueTelegramReplyJob } from "@/lib/ai/reply-debounce";
import { publishMessageNotification } from "@/lib/pusher";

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
      telegramUserId,
      displayName,
      messageText: text,
      telegramMessageId: message.message_id,
      chatId,
    });

    await publishMessageNotification(organization.id, recorded.notification).catch((error) => {
      console.error("Failed to publish message notification", error);
    });

    await enqueueTelegramReplyJob({
      organizationId: organization.id,
      leadId: recorded.leadId,
      telegramUserId,
      chatId,
    });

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
