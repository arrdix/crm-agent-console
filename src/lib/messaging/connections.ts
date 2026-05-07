import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { requireDb } from "@/db/require-db";
import { messagingConnections, organizations } from "@/db/schema";
import type { MessagingConnection, MessagingPlatform } from "@/lib/messaging/types";

export async function getMessagingConnection(input: {
  organizationId: string;
  platform: MessagingPlatform;
}): Promise<MessagingConnection | null> {
  const [connection] = await requireDb()
    .select()
    .from(messagingConnections)
    .where(
      and(
        eq(messagingConnections.organizationId, input.organizationId),
        eq(messagingConnections.platform, input.platform),
      ),
    )
    .limit(1);

  return connection ?? null;
}

export async function getRequiredMessagingConnection(input: {
  organizationId: string;
  platform: MessagingPlatform;
}): Promise<MessagingConnection> {
  const connection = await getMessagingConnection(input);

  if (connection) {
    return connection;
  }

  if (input.platform === "telegram") {
    const [organization] = await requireDb()
      .select()
      .from(organizations)
      .where(eq(organizations.id, input.organizationId))
      .limit(1);

    if (organization?.telegramBotToken && organization.telegramWebhookSecret) {
      const [created] = await requireDb()
        .insert(messagingConnections)
        .values({
          organizationId: input.organizationId,
          platform: "telegram",
          status: "connected",
          displayName: "Telegram bot",
          credentials: {
            botToken: organization.telegramBotToken,
          },
          config: {
            webhookSecret: organization.telegramWebhookSecret,
          },
          metadata: {
            createdFromOrganizationColumns: true,
          },
          connectedAt: new Date(),
          lastStatusAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [messagingConnections.organizationId, messagingConnections.platform],
          set: {
            credentials: {
              botToken: organization.telegramBotToken,
            },
            config: {
              webhookSecret: organization.telegramWebhookSecret,
            },
            status: "connected",
            updatedAt: sql`now()`,
          },
        })
        .returning();

      return created;
    }
  }

  throw new Error(`${input.platform} connection is not configured for this organization.`);
}

export async function findWhatsAppConnectionBySessionId(sessionId: string): Promise<MessagingConnection | null> {
  const [connection] = await requireDb()
    .select()
    .from(messagingConnections)
    .where(and(eq(messagingConnections.platform, "whatsapp"), eq(messagingConnections.externalId, sessionId)))
    .limit(1);

  return connection ?? null;
}

