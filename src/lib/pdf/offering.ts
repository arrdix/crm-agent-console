import { z } from "zod";
import { generatePdfBuffer } from "@/lib/pdf/pdfService";

const DEFAULT_OFFER_VALIDITY_DAYS = 14;
const DEFAULT_OFFER_NOTES =
  "Harga mengikuti ketentuan yang berlaku. Penawaran ini berlaku sampai tanggal yang tercantum.";

export const offeringPdfTemplateIdSchema = z.enum([
  "starter-offer-consultative",
  "starter-offer-executive",
  "starter-offer-implementation",
]);
export type OfferingPdfTemplateId = z.infer<typeof offeringPdfTemplateIdSchema>;

export const offeringDataSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1),
    company: z.string().trim().min(1),
  }),
  meta: z.object({
    offerId: z.string().trim().min(1),
    date: z.string().trim().min(1),
    validUntil: z.string().trim().min(1),
  }),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        name: z.string().trim().min(1),
        description: z.string().trim().default(""),
        specs: z.array(z.string().trim().min(1)).default([]),
        quantity: z.number().finite().nonnegative(),
        unitPrice: z.number().finite().nonnegative(),
        imageUrl: z.string(),
      }),
    )
    .min(1),
  totalAmount: z.number().finite().nonnegative(),
  notes: z.string(),
  agentName: z.string().trim().min(1).optional(),
  templateId: offeringPdfTemplateIdSchema.optional(),
});

export const offeringDraftSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1),
    company: z.string().trim().optional(),
  }),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1).optional(),
        name: z.string().trim().min(1),
        description: z.string().trim().default(""),
        specs: z.array(z.string().trim().min(1)).default([]),
        quantity: z.number().finite().nonnegative().optional(),
        unitPrice: z.number().finite().nonnegative(),
        imageUrl: z.string().optional(),
      }),
    )
    .min(1),
});

export type OfferingData = z.infer<typeof offeringDataSchema>;
export type OfferingDataInput = z.input<typeof offeringDataSchema>;
export type OfferingDraft = z.infer<typeof offeringDraftSchema>;
export type OfferingDraftInput = z.input<typeof offeringDraftSchema>;

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);

  nextDate.setDate(nextDate.getDate() + days);

  return nextDate;
}

function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function generateOfferId(date: Date) {
  const datePart = formatDateInput(date).replaceAll("-", "");
  const randomPart = crypto.randomUUID().slice(0, 8).toUpperCase();

  return `OFF-${datePart}-${randomPart}`;
}

function companyFallback(customerName: string, company: string | undefined) {
  const normalizedCompany = company?.trim();

  if (normalizedCompany) {
    return normalizedCompany;
  }

  const normalizedName = customerName.trim();

  return normalizedName || "Personal";
}

export function safeOfferingFilename(value: string) {
  const normalized = value.trim().replace(/[^a-zA-Z0-9._-]+/g, "-");

  return normalized || "offering";
}

export function buildOfferingDataFromDraft(
  draftInput: OfferingDraftInput,
  issuedAt = new Date(),
  agentName?: string,
): OfferingData {
  const draft = offeringDraftSchema.parse(draftInput);
  const normalizedAgentName = agentName?.trim();
  const items = draft.items.map((item) => ({
    id: item.id ?? item.name,
    name: item.name,
    description: item.description,
    specs: item.specs,
    quantity: item.quantity ?? 1,
    unitPrice: item.unitPrice,
    imageUrl: item.imageUrl ?? "",
  }));

  return {
    customer: {
      name: draft.customer.name,
      company: companyFallback(draft.customer.name, draft.customer.company),
    },
    meta: {
      offerId: generateOfferId(issuedAt),
      date: formatDateInput(issuedAt),
      validUntil: formatDateInput(addDays(issuedAt, DEFAULT_OFFER_VALIDITY_DAYS)),
    },
    items,
    totalAmount: items.reduce((total, item) => total + item.quantity * item.unitPrice, 0),
    notes: DEFAULT_OFFER_NOTES,
    ...(normalizedAgentName ? { agentName: normalizedAgentName } : {}),
  };
}

export async function generateOfferingPdf(data: OfferingDataInput) {
  const parsed = offeringDataSchema.parse(data);
  const pdfBuffer = await generatePdfBuffer(parsed);
  const offerId = safeOfferingFilename(parsed.meta.offerId);

  return {
    filename: `offering-${offerId}.pdf`,
    pdfBuffer,
  };
}
