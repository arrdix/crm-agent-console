import { z } from "zod";
import {
  buildOfferingDataFromDraft,
  offeringDataSchema,
  offeringDraftSchema,
  safeOfferingFilename,
  type OfferingDraftInput,
} from "@/lib/pdf/offering";
import { generatePromotionalPdfBuffer } from "@/lib/pdf/pdfService";

export const promotionalPdfTemplateIdSchema = z.enum([
  "starter-promo-seasonal",
  "starter-promo-winback",
  "starter-promo-partner",
]);
export type PromotionalPdfTemplateId = z.infer<typeof promotionalPdfTemplateIdSchema>;

export const promotionalDataSchema = offeringDataSchema.extend({
  leadSource: z.string().trim().optional(),
  templateId: promotionalPdfTemplateIdSchema.optional(),
});

export const promotionalDraftSchema = offeringDraftSchema.extend({
  leadSource: z.string().trim().optional(),
});

export type PromotionalData = z.infer<typeof promotionalDataSchema>;
export type PromotionalDataInput = z.input<typeof promotionalDataSchema>;
export type PromotionalDraft = z.infer<typeof promotionalDraftSchema>;
export type PromotionalDraftInput = z.input<typeof promotionalDraftSchema>;

export function buildPromotionalDataFromDraft(
  draftInput: PromotionalDraftInput,
  issuedAt = new Date(),
  agentName?: string,
): PromotionalData {
  const draft = promotionalDraftSchema.parse(draftInput);
  const offeringData = buildOfferingDataFromDraft(draft as OfferingDraftInput, issuedAt, agentName);

  return {
    customer: offeringData.customer,
    meta: offeringData.meta,
    items: offeringData.items,
    totalAmount: offeringData.totalAmount,
    notes: offeringData.notes,
    ...(offeringData.agentName ? { agentName: offeringData.agentName } : {}),
    leadSource: draft.leadSource?.trim() || "Messaging conversation",
  };
}

export async function generatePromotionalPdf(data: PromotionalDataInput) {
  const parsed = promotionalDataSchema.parse(data);
  const offerId = safeOfferingFilename(parsed.meta.offerId);
  const pdfBuffer = await generatePromotionalPdfBuffer(parsed);

  return {
    filename: `promotional-${offerId}.pdf`,
    pdfBuffer,
  };
}
