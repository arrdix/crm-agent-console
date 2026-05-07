import type { messagingConnections, messagingPlatformEnum } from "@/db/schema";

export type MessagingPlatform = (typeof messagingPlatformEnum.enumValues)[number];
export type MessagingConnection = typeof messagingConnections.$inferSelect;

export type NormalizedInboundMessage = {
  platform: MessagingPlatform;
  organizationId: string;
  externalMessageId: string;
  externalContactId: string;
  externalChatId: string;
  displayName: string | null;
  phone: string | null;
  text: string;
  messageType: string;
  occurredAt: Date;
  providerMetadata: Record<string, unknown>;
};

export type ProviderSendResult = {
  status: "queued" | "sent";
  metadata?: Record<string, unknown>;
};

