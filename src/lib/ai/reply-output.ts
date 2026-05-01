import { z } from "zod";
import { offeringDraftSchema } from "@/lib/pdf/offering";

const noOfferActionSchema = z.object({
  type: z.literal("none"),
});

const askConsentOfferActionSchema = z.object({
  type: z.literal("ask_consent"),
});

const collectMissingFieldsOfferActionSchema = z.object({
  type: z.literal("collect_missing_fields"),
  missingFields: z.array(z.string().trim().min(1)).min(1),
});

const generatePdfOfferActionSchema = z.object({
  type: z.literal("generate_pdf"),
  offerData: offeringDraftSchema,
});

export const offerActionSchema = z.discriminatedUnion("type", [
  noOfferActionSchema,
  askConsentOfferActionSchema,
  collectMissingFieldsOfferActionSchema,
  generatePdfOfferActionSchema,
]);

export const agentReplySchema = z.object({
  messages: z.array(z.string().trim().min(1)).min(1).max(2),
  offerAction: offerActionSchema.default({ type: "none" }),
});

export type AgentReplyOutput = z.infer<typeof agentReplySchema>;

export function replyMessagesToText(messages: string[]) {
  return messages.join("\n");
}
