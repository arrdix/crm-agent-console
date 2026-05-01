import type { organizations } from "@/db/schema";
import { messages } from "@/db/schema";
import { requireDb } from "@/db/require-db";
import { generateAgentReply, type PipelineResult } from "@/lib/ai/pipeline";
import { finishPipelineRun, startPipelineRun, traceStep } from "@/lib/ai/pipeline-trace";
import { buildOfferingDataFromDraft, generateOfferingPdf } from "@/lib/pdf/offering";
import { sendTelegramDocument, sendTelegramMessage } from "@/lib/telegram";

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

  const queryText = pending.messages.join("\n");
  const traceRun = await startPipelineRun({
    organizationId: pending.organization.id,
    leadId: pending.leadId,
    trigger: "telegram_reply",
    inputSummary: `${pending.messages.length} inbound message(s), ${queryText.length} characters`,
  });
  let result: PipelineResult;

  try {
    result = await generateAgentReply({
      organization: pending.organization,
      leadId: pending.leadId,
      displayName: pending.displayName,
      queryText,
      traceRun,
    });
  } catch (error) {
    await finishPipelineRun(traceRun, {
      status: "failed",
      errorSummary: error instanceof Error ? error.message : "Agent reply failed.",
    });

    throw error;
  }

  if (result.dropped) {
    await finishPipelineRun(traceRun, {
      status: "dropped",
      outputSummary: result.reason ?? "Message dropped by spam check.",
    });

    return;
  }

  if (result.replyMessages?.length) {
    const replyMessages = result.replyMessages;

    try {
      await traceStep(
        traceRun,
        "telegram_send",
        {
          metadata: {
            replyMessageCount: result.replyMessages.length,
          },
        },
        async () => {
          for (let index = 0; index < replyMessages.length; index += 1) {
            const sentMessage = await sendTelegramMessage(pending.organization.telegramBotToken, pending.chatId, replyMessages[index]);

            if (!sentMessage) {
              throw new Error("Telegram sendMessage returned false.");
            }

            if (index < replyMessages.length - 1) {
              await wait(600);
            }
          }
        },
      );
    } catch (error) {
      await finishPipelineRun(traceRun, {
        status: "failed",
        outputSummary: `Generated ${replyMessages.length} reply message(s), but Telegram send failed.`,
        errorSummary: error instanceof Error ? error.message : "Telegram send failed.",
      });

      throw error;
    }
  }

  if (result.offerAction?.type === "generate_pdf") {
    const offerAction = result.offerAction;

    try {
      const sent = await traceStep(
        traceRun,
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
            pending.organization.telegramBotToken,
            pending.chatId,
            pdfBuffer,
            filename,
            "Berikut surat penawaran produknya.",
          );

          if (!sentDocument) {
            throw new Error("Telegram sendDocument returned false.");
          }

          await requireDb().insert(messages).values({
            leadId: pending.leadId,
            organizationId: pending.organization.id,
            content: `Offering PDF sent: ${filename}`,
            sender: "ai",
            metadata: {
              action: "generate_offering_pdf",
              filename,
              offerId: offeringData.meta.offerId,
            },
          });

          return true;
        },
      );

      if (!sent) {
        await sendTelegramMessage(
          pending.organization.telegramBotToken,
          pending.chatId,
          "Maaf kak, surat penawarannya belum berhasil terkirim. Saya coba bantu lagi setelah ini.",
        );

        await finishPipelineRun(traceRun, {
          status: "failed",
          outputSummary: `Generated ${result.replyMessages?.length ?? 0} reply message(s), but offering PDF was not sent.`,
          errorSummary: "Telegram sendDocument returned false.",
        });

        return;
      }
    } catch (error) {
      console.error("Offering PDF action failed", error);

      await sendTelegramMessage(
        pending.organization.telegramBotToken,
        pending.chatId,
        "Maaf kak, surat penawarannya belum bisa dibuat karena ada kendala teknis. Saya bantu ulang sebentar lagi ya.",
      );

      await finishPipelineRun(traceRun, {
        status: "failed",
        outputSummary: `Generated ${result.replyMessages?.length ?? 0} reply message(s), but offering PDF failed.`,
        errorSummary: error instanceof Error ? error.message : "Offering PDF action failed.",
      });

      return;
    }
  }

  await finishPipelineRun(traceRun, {
    status: "success",
    outputSummary: `Generated ${result.replyMessages?.length ?? 0} reply message(s); offer action ${result.offerAction?.type ?? "none"}.`,
  });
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
