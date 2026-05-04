import { z } from "zod";
import { generateInvoicePdfBuffer } from "@/lib/pdf/pdfService";

const DEFAULT_INVOICE_DUE_DAYS = 14;
const DEFAULT_INVOICE_PAYMENT_NOTES =
  "Pembayaran dapat dilakukan melalui transfer bank. Cantumkan nomor invoice pada berita transfer.";

export const invoicePdfTemplateIdSchema = z.enum([
  "starter-invoice-ledger",
  "starter-invoice-studio",
  "starter-invoice-bureau",
]);
export type InvoicePdfTemplateId = z.infer<typeof invoicePdfTemplateIdSchema>;

export const invoiceDraftSchema = z.object({
  billTo: z.object({
    name: z.string().trim().min(1),
    company: z.string().trim().optional(),
    address: z.string().trim().optional(),
    email: z.string().trim().optional(),
    taxId: z.string().trim().optional(),
  }),
  items: z
    .array(
      z.object({
        id: z.string().trim().optional(),
        name: z.string().trim().min(1),
        description: z.string().trim().default(""),
        quantity: z.number().finite().positive().optional(),
        unitPrice: z.number().finite().nonnegative(),
      }),
    )
    .min(1),
  seller: z
    .object({
      name: z.string().trim().optional(),
      address: z.string().trim().optional(),
      email: z.string().trim().optional(),
      phone: z.string().trim().optional(),
    })
    .optional(),
  invoiceNumber: z.string().trim().optional(),
  issueDate: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  taxLabel: z.string().trim().optional(),
  taxAmount: z.number().finite().nonnegative().optional(),
  feeLabel: z.string().trim().optional(),
  feeAmount: z.number().finite().nonnegative().optional(),
  paymentNotes: z.string().trim().optional(),
});

export const invoiceDataSchema = z.object({
  seller: z
    .object({
      name: z.string().trim().min(1),
      address: z.string().trim().default(""),
      email: z.string().trim().default(""),
      phone: z.string().trim().default(""),
    })
    .optional(),
  billTo: z.object({
    name: z.string().trim().min(1),
    company: z.string().trim().min(1),
    address: z.string().trim().default(""),
    email: z.string().trim().default(""),
    taxId: z.string().trim().default(""),
  }),
  meta: z.object({
    invoiceNumber: z.string().trim().min(1),
    date: z.string().trim().min(1),
    dueDate: z.string().trim().min(1),
  }),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        name: z.string().trim().min(1),
        description: z.string().trim().default(""),
        quantity: z.number().finite().nonnegative(),
        unitPrice: z.number().finite().nonnegative(),
      }),
    )
    .min(1),
  subtotalAmount: z.number().finite().nonnegative(),
  taxLabel: z.string().trim().default("PPN"),
  taxAmount: z.number().finite().nonnegative().default(0),
  feeLabel: z.string().trim().default("Biaya tambahan"),
  feeAmount: z.number().finite().nonnegative().default(0),
  totalAmount: z.number().finite().nonnegative(),
  paymentNotes: z.string().trim().min(1),
  agentName: z.string().trim().min(1).optional(),
  templateId: invoicePdfTemplateIdSchema.optional(),
});

export type InvoiceDraft = z.infer<typeof invoiceDraftSchema>;
export type InvoiceDraftInput = z.input<typeof invoiceDraftSchema>;
export type InvoiceData = z.infer<typeof invoiceDataSchema>;
export type InvoiceDataInput = z.input<typeof invoiceDataSchema>;

export function safeInvoiceFilename(value: string) {
  const normalized = value.trim().replace(/[^a-zA-Z0-9._-]+/g, "-");

  return normalized || "invoice";
}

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

function generateInvoiceNumber(date: Date) {
  const datePart = formatDateInput(date).replaceAll("-", "");
  const randomPart = crypto.randomUUID().slice(0, 6).toUpperCase();

  return `INV-${datePart}-${randomPart}`;
}

export function buildInvoiceDataFromDraft(
  draftInput: InvoiceDraftInput,
  issuedAt = new Date(),
  sellerName?: string,
): InvoiceData {
  const draft = invoiceDraftSchema.parse(draftInput);
  const normalizedSellerName = sellerName?.trim();
  const seller = draft.seller ?? {};
  const items = draft.items.map((item) => ({
    id: item.id ?? item.name,
    name: item.name,
    description: item.description,
    quantity: item.quantity ?? 1,
    unitPrice: item.unitPrice,
  }));
  const subtotalAmount = items.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
  const taxAmount = draft.taxAmount ?? 0;
  const feeAmount = draft.feeAmount ?? 0;
  const invoiceNumber = draft.invoiceNumber?.trim() || generateInvoiceNumber(issuedAt);

  return {
    seller: {
      name: seller.name?.trim() || normalizedSellerName || "Organization",
      address: seller.address?.trim() || "",
      email: seller.email?.trim() || "",
      phone: seller.phone?.trim() || "",
    },
    billTo: {
      name: draft.billTo.name,
      company: draft.billTo.company?.trim() || draft.billTo.name,
      address: draft.billTo.address?.trim() || "",
      email: draft.billTo.email?.trim() || "",
      taxId: draft.billTo.taxId?.trim() || "",
    },
    meta: {
      invoiceNumber,
      date: draft.issueDate?.trim() || formatDateInput(issuedAt),
      dueDate: draft.dueDate?.trim() || formatDateInput(addDays(issuedAt, DEFAULT_INVOICE_DUE_DAYS)),
    },
    items,
    subtotalAmount,
    taxLabel: draft.taxLabel?.trim() || "PPN",
    taxAmount,
    feeLabel: draft.feeLabel?.trim() || "Biaya tambahan",
    feeAmount,
    totalAmount: subtotalAmount + taxAmount + feeAmount,
    paymentNotes: draft.paymentNotes?.trim() || DEFAULT_INVOICE_PAYMENT_NOTES,
  };
}

export async function generateInvoicePdf(data: InvoiceDataInput) {
  const parsed = invoiceDataSchema.parse(data);
  const pdfBuffer = await generateInvoicePdfBuffer(parsed);
  const invoiceNumber = safeInvoiceFilename(parsed.meta.invoiceNumber);

  return {
    filename: `invoice-${invoiceNumber}.pdf`,
    pdfBuffer,
  };
}
