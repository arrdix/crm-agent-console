import type { organizations } from "@/db/schema";
import { generateAgentReply } from "@/lib/ai/pipeline";
import { sendTelegramMessage } from "@/lib/telegram";

export const AGENT_REPLY_DEBOUNCE_MS = 1 * 60 * 1000;

type PendingReply = {
  timer: ReturnType<typeof setTimeout>;
  organization: typeof organizations.$inferSelect;
  leadId: string;
  telegramUserId: string;
  displayName: string | null;
  chatId: number;
  messages: string[];
};

const pendingReplies = new Map<string, PendingReply>();

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function pendingReplyKey(organizationId: string, chatId: number, telegramUserId: string) {
  return `${organizationId}:${chatId}:${telegramUserId}`;
}

async function flushPendingReply(key: string, pending: PendingReply) {
  if (pendingReplies.get(key) !== pending) {
    return;
  }

  pendingReplies.delete(key);

  const result = await generateAgentReply({
    organization: pending.organization,
    leadId: pending.leadId,
    displayName: pending.displayName,
    queryText: pending.messages.join("\n"),
  });

  if (!result.dropped && result.replyMessages?.length) {
    for (let index = 0; index < result.replyMessages.length; index += 1) {
      await sendTelegramMessage(pending.organization.telegramBotToken, pending.chatId, result.replyMessages[index]);

      if (index < result.replyMessages.length - 1) {
        await wait(600);
      }
    }
  }
}

export function scheduleAgentReply(input: Omit<PendingReply, "timer" | "messages"> & { messageText: string }) {
  const key = pendingReplyKey(input.organization.id, input.chatId, input.telegramUserId);
  const existing = pendingReplies.get(key);

  if (existing) {
    clearTimeout(existing.timer);
  }

  const pending: PendingReply = {
    organization: input.organization,
    leadId: input.leadId,
    telegramUserId: input.telegramUserId,
    displayName: input.displayName,
    chatId: input.chatId,
    messages: [...(existing?.messages ?? []), input.messageText],
    timer: setTimeout(() => {
      flushPendingReply(key, pending).catch((error) => {
        console.error("Delayed agent reply failed", error);
      });
    }, AGENT_REPLY_DEBOUNCE_MS),
  };

  pendingReplies.set(key, pending);
}
