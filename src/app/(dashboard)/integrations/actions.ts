"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { messagingConnections, organizations } from "@/db/schema";
import { getAppBaseUrl } from "@/lib/app-config";
import { requireCurrentOrganization } from "@/lib/current-company";
import { recordIntegrationHealthEvent } from "@/lib/integration-health";
import { getWhatsAppSessionStatus, logoutWhatsAppSession, startTelegramConnection, startWhatsAppSession } from "@/lib/messaging/providers";

export type IntegrationActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type WhatsAppLoginStatus = "disconnected" | "connecting" | "waiting_for_scan" | "connected" | "failed";

export type WhatsAppLoginSnapshot = {
  status: WhatsAppLoginStatus;
  sessionId: string;
  qr: string;
  message: string;
  terminal: boolean;
  expired: boolean;
  lastStatusAt: string | null;
};

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function buildTelegramWebhookUrl() {
  const appBaseUrl = getAppBaseUrl();

  return appBaseUrl ? `${appBaseUrl}/api/webhooks/telegram` : null;
}

function connectionStatus(value: unknown): WhatsAppLoginStatus {
  if (value === "connected" || value === "waiting_for_scan" || value === "connecting") {
    return value;
  }

  if (value === "not_found") {
    return "disconnected";
  }

  return "failed";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringValue(record: Record<string, unknown>, key: string) {
  const value = record[key];

  return typeof value === "string" ? value : "";
}

function clearTransientWhatsAppMetadata(metadata: Record<string, unknown>) {
  const rest = { ...metadata };

  delete rest.qr;
  delete rest.loginExpired;
  delete rest.expiredAt;
  return rest;
}

function whatsappMessage(input: {
  status: WhatsAppLoginStatus;
  rawStatus?: unknown;
  expired?: boolean;
  fallback?: string;
}) {
  if (input.expired) {
    return "Login expired. Start again to generate a new QR.";
  }

  if (input.rawStatus === "not_found") {
    return "WhatsApp session was not found. Start again to generate a new QR.";
  }

  if (input.fallback) {
    return input.fallback;
  }

  if (input.status === "connected") {
    return "WhatsApp connected.";
  }

  if (input.status === "waiting_for_scan") {
    return "Scan the QR code to connect WhatsApp.";
  }

  if (input.status === "connecting") {
    return "WhatsApp session is connecting.";
  }

  if (input.status === "failed") {
    return "WhatsApp login failed. Start again to generate a new QR.";
  }

  return "WhatsApp is disconnected.";
}

function whatsappSnapshot(input: {
  status: WhatsAppLoginStatus;
  metadata?: Record<string, unknown>;
  rawStatus?: unknown;
  message?: string;
  sessionId?: string;
  lastStatusAt?: Date | string | null;
  terminal?: boolean;
  expired?: boolean;
}): WhatsAppLoginSnapshot {
  const metadata = input.metadata ?? {};
  const expired = input.expired ?? (metadata.loginExpired === true);
  const terminal = input.terminal ?? (input.status === "connected" || input.status === "failed" || expired);
  const qr = input.status === "waiting_for_scan" && !expired ? stringValue(metadata, "qr") : "";

  return {
    status: input.status,
    sessionId: input.sessionId ?? "",
    qr,
    message: whatsappMessage({
      status: input.status,
      rawStatus: input.rawStatus,
      expired,
      fallback: input.message,
    }),
    terminal,
    expired,
    lastStatusAt: input.lastStatusAt ? new Date(input.lastStatusAt).toISOString() : null,
  };
}

function normalizeGatewayResult(result: unknown) {
  const metadata = isRecord(result) ? result : { result };
  const rawStatus = metadata.status;
  const storageStatus = connectionStatus(rawStatus);
  const flowStatus: WhatsAppLoginStatus = rawStatus === "not_found" ? "failed" : storageStatus;

  return { metadata, rawStatus, storageStatus, flowStatus };
}

async function upsertWhatsAppConnection(input: {
  organizationId: string;
  sessionId: string;
  status: WhatsAppLoginStatus;
  metadata: Record<string, unknown>;
}) {
  await requireDb()
    .insert(messagingConnections)
    .values({
      organizationId: input.organizationId,
      platform: "whatsapp",
      status: input.status,
      displayName: "WhatsApp session",
      externalId: input.sessionId,
      config: { sessionId: input.sessionId },
      metadata: input.metadata,
      connectedAt: input.status === "connected" ? new Date() : null,
      lastStatusAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [messagingConnections.organizationId, messagingConnections.platform],
      set: {
        status: input.status,
        displayName: "WhatsApp session",
        externalId: input.sessionId,
        config: { sessionId: input.sessionId },
        metadata: input.metadata,
        connectedAt: input.status === "connected" ? sql`now()` : sql`${messagingConnections.connectedAt}`,
        lastStatusAt: sql`now()`,
        updatedAt: sql`now()`,
      },
    });
}

async function recordHealth(input: {
  organizationId: string;
  service: string;
  operation: string;
  status: "success" | "failed";
  errorSummary?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await recordIntegrationHealthEvent(input);
  } catch (error) {
    console.error("Integration health event recording failed", error);
  }
}

const telegramSchema = z.object({
  botToken: z.string().min(1, "Telegram bot token is required."),
});

export async function connectTelegram(
  _state: IntegrationActionState,
  formData: FormData,
): Promise<IntegrationActionState> {
  const { organization } = await requireCurrentOrganization();
  const parsed = telegramSchema.safeParse({
    botToken: formValue(formData, "botToken"),
  });

  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the Telegram credentials." };
  }

  const webhookUrl = buildTelegramWebhookUrl();

  if (!webhookUrl) {
    await recordHealth({
      organizationId: organization.id,
      service: "telegram_webhook",
      operation: "setWebhook",
      status: "failed",
      errorSummary: "APP_BASE_URL is not configured.",
      metadata: { webhookUrlConfigured: false },
    });

    return { status: "error", message: "APP_BASE_URL is not configured." };
  }

  const webhookResult = await startTelegramConnection({
    botToken: parsed.data.botToken,
    webhookUrl,
    webhookSecret: organization.id,
  });

  if (!webhookResult.ok) {
    await recordHealth({
      organizationId: organization.id,
      service: "telegram_webhook",
      operation: "setWebhook",
      status: "failed",
      errorSummary: webhookResult.error,
      metadata: { webhookUrlConfigured: true },
    });

    return { status: "error", message: webhookResult.error };
  }

  const db = requireDb();

  await db
    .insert(messagingConnections)
    .values({
      organizationId: organization.id,
      platform: "telegram",
      status: "connected",
      displayName: "Telegram bot",
      credentials: { botToken: parsed.data.botToken },
      config: { webhookSecret: organization.id, webhookUrl },
      connectedAt: new Date(),
      lastStatusAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [messagingConnections.organizationId, messagingConnections.platform],
      set: {
        status: "connected",
        displayName: "Telegram bot",
        credentials: { botToken: parsed.data.botToken },
        config: { webhookSecret: organization.id, webhookUrl },
        connectedAt: sql`now()`,
        lastStatusAt: sql`now()`,
        updatedAt: sql`now()`,
      },
    });

  await db
    .update(organizations)
    .set({
      telegramBotToken: parsed.data.botToken,
      telegramWebhookSecret: organization.id,
      updatedAt: sql`now()`,
    })
    .where(eq(organizations.id, organization.id));

  await recordHealth({
    organizationId: organization.id,
    service: "telegram_webhook",
    operation: "setWebhook",
    status: "success",
    metadata: { webhookUrlConfigured: true },
  });

  revalidatePath("/integrations");

  return { status: "success", message: "Telegram webhook connected." };
}

export async function startWhatsAppLogin(): Promise<WhatsAppLoginSnapshot> {
  const { organization } = await requireCurrentOrganization();
  const sessionId = organization.id;

  try {
    const result = await startWhatsAppSession(sessionId);
    const { metadata, rawStatus, storageStatus, flowStatus } = normalizeGatewayResult(result);

    await upsertWhatsAppConnection({
      organizationId: organization.id,
      sessionId,
      status: storageStatus,
      metadata,
    });

    await recordHealth({
      organizationId: organization.id,
      service: "whatsapp_gateway",
      operation: "startSession",
      status: "success",
      metadata: result,
    });

    revalidatePath("/integrations");

    return whatsappSnapshot({
      status: flowStatus,
      metadata,
      rawStatus,
      sessionId,
      lastStatusAt: new Date(),
      terminal: flowStatus === "connected" || flowStatus === "failed",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "WhatsApp session could not be started.";

    await recordHealth({
      organizationId: organization.id,
      service: "whatsapp_gateway",
      operation: "startSession",
      status: "failed",
      errorSummary: message,
    });

    return whatsappSnapshot({
      status: "failed",
      metadata: {},
      message,
      sessionId,
      lastStatusAt: new Date(),
      terminal: true,
    });
  }
}

export async function pollWhatsAppLogin(): Promise<WhatsAppLoginSnapshot> {
  const { organization } = await requireCurrentOrganization();
  const [connection] = await requireDb()
    .select()
    .from(messagingConnections)
    .where(and(eq(messagingConnections.organizationId, organization.id), eq(messagingConnections.platform, "whatsapp")))
    .limit(1);

  try {
    const result = await getWhatsAppSessionStatus(organization.id);
    const { metadata, rawStatus, storageStatus, flowStatus } = normalizeGatewayResult(result);

    if (connection) {
      await requireDb()
        .update(messagingConnections)
        .set({
          status: storageStatus,
          externalId: organization.id,
          config: { sessionId: organization.id },
          metadata,
          connectedAt: storageStatus === "connected" ? sql`now()` : connection.connectedAt,
          lastStatusAt: sql`now()`,
          updatedAt: sql`now()`,
        })
        .where(eq(messagingConnections.id, connection.id));
    } else {
      await upsertWhatsAppConnection({
        organizationId: organization.id,
        sessionId: organization.id,
        status: storageStatus,
        metadata,
      });
    }

    revalidatePath("/integrations");

    return whatsappSnapshot({
      status: flowStatus,
      metadata,
      rawStatus,
      sessionId: organization.id,
      lastStatusAt: new Date(),
      terminal: flowStatus === "connected" || flowStatus === "failed",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "WhatsApp status could not be refreshed.";

    await recordHealth({
      organizationId: organization.id,
      service: "whatsapp_gateway",
      operation: "getSessionStatus",
      status: "failed",
      errorSummary: message,
    });

    return whatsappSnapshot({
      status: "failed",
      metadata: {},
      message,
      sessionId: organization.id,
      lastStatusAt: new Date(),
      terminal: true,
    });
  }
}

export async function refreshWhatsAppStatus(): Promise<WhatsAppLoginSnapshot> {
  return pollWhatsAppLogin();
}

export async function expireWhatsAppLogin(): Promise<WhatsAppLoginSnapshot> {
  const { organization } = await requireCurrentOrganization();
  const [connection] = await requireDb()
    .select()
    .from(messagingConnections)
    .where(and(eq(messagingConnections.organizationId, organization.id), eq(messagingConnections.platform, "whatsapp")))
    .limit(1);
  const expiredAt = new Date().toISOString();
  const metadata = {
    ...clearTransientWhatsAppMetadata(connection?.metadata ?? {}),
    loginExpired: true,
    expiredAt,
  };

  await upsertWhatsAppConnection({
    organizationId: organization.id,
    sessionId: organization.id,
    status: "failed",
    metadata,
  });

  revalidatePath("/integrations");

  return whatsappSnapshot({
    status: "failed",
    metadata,
    sessionId: organization.id,
    lastStatusAt: new Date(),
    terminal: true,
    expired: true,
  });
}

export async function disconnectWhatsApp() {
  const { organization } = await requireCurrentOrganization();
  const [connection] = await requireDb()
    .select()
    .from(messagingConnections)
    .where(and(eq(messagingConnections.organizationId, organization.id), eq(messagingConnections.platform, "whatsapp")))
    .limit(1);

  if (connection) {
    await logoutWhatsAppSession(organization.id).catch((error) => {
      console.error("WhatsApp logout failed", error);
    });
  }

  if (connection) {
    await requireDb()
      .update(messagingConnections)
      .set({
        status: "disconnected",
        metadata: {
          ...clearTransientWhatsAppMetadata(connection.metadata),
          disconnectedAt: new Date().toISOString(),
        },
        connectedAt: null,
        lastStatusAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(eq(messagingConnections.id, connection.id));
  }

  revalidatePath("/integrations");
}
