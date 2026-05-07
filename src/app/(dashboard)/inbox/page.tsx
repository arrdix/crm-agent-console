import { desc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { InboxView } from "@/components/views/inbox-view";
import { requireDb } from "@/db/require-db";
import { leads, messages } from "@/db/schema";
import { requireCurrentOrganization } from "@/lib/current-company";
import {
  normalizeQualificationSummary,
  qualificationStatusLabel,
  qualificationStatusTone,
} from "@/lib/qualification";

const MAX_LEADS = 100;
const MAX_MESSAGES = 1000;

type MessageRow = {
  id: string;
  leadId: string;
  content: string;
  sender: "ai" | "user" | "human";
  createdAt: Date;
};

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function buildInboxData(leadRows: Array<typeof leads.$inferSelect>, messageRows: MessageRow[]) {
  const messagesByLead = new Map<string, MessageRow[]>();

  for (const message of messageRows) {
    const thread = messagesByLead.get(message.leadId) ?? [];
    thread.push(message);
    messagesByLead.set(message.leadId, thread);
  }

  return leadRows
    .map((lead) => {
      const thread = (messagesByLead.get(lead.id) ?? []).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const latestMessage = thread.at(-1);

      return {
        id: lead.id,
        name: lead.name?.trim() || lead.displayName?.trim() || `${lead.platform === "whatsapp" ? "WhatsApp" : "Telegram"} contact ${lead.externalContactId ?? lead.telegramUserId}`,
        platform: lead.platform,
        externalContactId: lead.externalContactId ?? lead.telegramUserId,
        telegramUserId: lead.telegramUserId,
        phone: lead.phone?.trim() || "",
        firstContact: formatDate(lead.createdAt),
        intent: qualificationStatusLabel(lead.qualificationStatus),
        tone: qualificationStatusTone(lead.qualificationStatus),
        qualificationScore: lead.intentScore,
        qualificationStatus: {
          status: lead.qualificationStatus,
          label: qualificationStatusLabel(lead.qualificationStatus),
          tone: qualificationStatusTone(lead.qualificationStatus),
        },
        qualificationSummary: normalizeQualificationSummary(lead.qualificationSummary),
        summary: latestMessage?.content ?? "No messages yet.",
        time: latestMessage ? formatTime(latestMessage.createdAt) : formatTime(lead.updatedAt),
        lastMessageAt: latestMessage?.createdAt.toISOString() ?? lead.updatedAt.toISOString(),
        unread: 0,
        messages: thread.map((message) => ({
          id: message.id,
          role: message.sender,
          text: message.content,
          time: formatTime(message.createdAt),
        })),
      };
    })
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
    .map((conversation) => ({
      id: conversation.id,
      name: conversation.name,
      platform: conversation.platform,
      externalContactId: conversation.externalContactId,
      telegramUserId: conversation.telegramUserId,
      phone: conversation.phone,
      firstContact: conversation.firstContact,
      intent: conversation.intent,
      tone: conversation.tone,
      qualificationScore: conversation.qualificationScore,
      qualificationStatus: conversation.qualificationStatus,
      qualificationSummary: conversation.qualificationSummary,
      summary: conversation.summary,
      time: conversation.time,
      unread: conversation.unread,
      messages: conversation.messages,
    }));
}

export default async function InboxPage() {
  await connection();

  const db = requireDb();
  const { organization } = await requireCurrentOrganization();
  const organizationId = organization.id;

  const [leadRows, messageRows] = await Promise.all([
    db
      .select()
      .from(leads)
      .where(eq(leads.organizationId, organizationId))
      .orderBy(desc(leads.updatedAt))
      .limit(MAX_LEADS),
    db
      .select({
        id: messages.id,
        leadId: messages.leadId,
        content: messages.content,
        sender: messages.sender,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(eq(messages.organizationId, organizationId))
      .orderBy(desc(messages.createdAt))
      .limit(MAX_MESSAGES),
  ]);

  return <InboxView conversations={buildInboxData(leadRows, messageRows)} />;
}
