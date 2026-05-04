import { z } from "zod";
import { invoiceDraftSchema } from "@/lib/pdf/invoice";
import { offeringDraftSchema } from "@/lib/pdf/offering";
import { promotionalDraftSchema } from "@/lib/pdf/promotional";

export const documentActionDocumentTypeSchema = z.enum([
  "offering_letter",
  "invoice",
  "promotional_letter",
]);

const noDocumentActionSchema = z.object({
  type: z.literal("none"),
});

const askConsentDocumentActionSchema = z.object({
  type: z.literal("ask_consent"),
  documentType: documentActionDocumentTypeSchema,
});

const collectMissingFieldsDocumentActionSchema = z.object({
  type: z.literal("collect_missing_fields"),
  documentType: documentActionDocumentTypeSchema,
  missingFields: z.array(z.string().trim().min(1)).min(1),
});

const generateOfferingPdfDocumentActionSchema = z.object({
  type: z.literal("generate_pdf"),
  documentType: z.literal("offering_letter"),
  documentData: offeringDraftSchema,
});

const generateInvoicePdfDocumentActionSchema = z.object({
  type: z.literal("generate_pdf"),
  documentType: z.literal("invoice"),
  documentData: invoiceDraftSchema,
});

const generatePromotionalPdfDocumentActionSchema = z.object({
  type: z.literal("generate_pdf"),
  documentType: z.literal("promotional_letter"),
  documentData: promotionalDraftSchema,
});

export const documentActionSchema = z.union([
  noDocumentActionSchema,
  askConsentDocumentActionSchema,
  collectMissingFieldsDocumentActionSchema,
  generateOfferingPdfDocumentActionSchema,
  generateInvoicePdfDocumentActionSchema,
  generatePromotionalPdfDocumentActionSchema,
]);

export const agentReplySchema = z.object({
  messages: z.array(z.string().trim().min(1)).min(1).max(2),
  documentAction: documentActionSchema.default({ type: "none" }),
});

export type AgentReplyOutput = z.infer<typeof agentReplySchema>;

export function replyMessagesToText(messages: string[]) {
  return messages.join("\n");
}
