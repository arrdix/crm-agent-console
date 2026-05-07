import type { messages, organizations } from "@/db/schema";
import type { RetrievedKnowledgeChunk } from "@/lib/ai/vector-store";
import type { QualificationSummary } from "@/lib/qualification";

type AgentOrganization = Pick<
  typeof organizations.$inferSelect,
  "name" | "brandVoice" | "replyInstructions" | "conversationRules" | "defaultLanguage"
>;

type ReplyLead = {
  name: string | null;
  phone: string | null;
  intentScore: number;
  qualificationStatus: string;
  qualificationSummary?: QualificationSummary;
};

type ReplyMessage = Pick<typeof messages.$inferSelect, "sender" | "content">;

export type BuildAgentReplyPromptInput = {
  organization: AgentOrganization;
  lead: ReplyLead;
  knowledgeChunks: Pick<RetrievedKnowledgeChunk, "chunkText">[];
  recentMessages: ReplyMessage[];
};

export function buildAgentReplyPrompt({
  organization,
  lead,
  knowledgeChunks,
  recentMessages,
}: BuildAgentReplyPromptInput) {
  const today = new Date().toISOString().slice(0, 10);

  return [
    "You are a CRM AI agent replying to a lead in a messaging conversation.",
    `Organization: ${organization.name}`,
    `Today: ${today}`,
    `Brand voice:\n${organization.brandVoice}`,
    `Reply instructions:\n${organization.replyInstructions}`,
    `Conversation rules:\n${organization.conversationRules}`,
    `Default language:\nAlways reply in ${organization.defaultLanguage}.`,
    `Lead:\n${JSON.stringify(lead)}`,
    `Relevant knowledge:\n${knowledgeChunks.map((chunk) => `- ${chunk.chunkText}`).join("\n") || "- No matching knowledge found."}`,
    `Recent conversation:\n${recentMessages.map((message) => `${message.sender}: ${message.content}`).join("\n")}`,
    [
      "Return the next messaging reply as JSON with this exact shape:",
      '{"messages": ["message bubble 1", "optional message bubble 2"], "documentAction": {"type": "none"}}',
      "Return 1 or 2 message bubbles.",
      "Use 1 bubble for short acknowledgements, confirmations, or simple one-sentence replies.",
      "Use 2 bubbles only when the reply naturally has two distinct parts, such as answering the lead first and then asking one useful follow-up question.",
      'Do not split tiny replies like "Siap kak, boleh."',
      "Do not return more than 2 bubbles.",
      "Document automation rules:",
      'documentAction.type must be exactly one of "none", "ask_consent", "collect_missing_fields", or "generate_pdf".',
      'documentAction.documentType must be one of "offering_letter", "invoice", or "promotional_letter" when the type is not "none".',
      "Use documentAction.type none when the user is not discussing a document that should be generated.",
      "Use ask_consent when the user appears interested in a document but has not clearly agreed to receive a generated PDF yet. The message should ask for permission to prepare the document.",
      'Treat short affirmative replies such as "boleh", "ya", "oke", "ok", "lanjut", or "setuju" as consent only when the recent conversation shows the AI just offered to prepare that document.',
      "Use collect_missing_fields when the user has consented but any non-defaultable PDF field is unavailable. Ask only for the missing required details for the selected document type.",
      "Use generate_pdf only after clear consent and only when every required documentData field is grounded in the recent conversation, lead data, or relevant knowledge.",
      'For offering_letter and promotional_letter, documentData must be valid JSON with this shape: {"customer": {"name": "Customer name", "company": "Company name if known"}, "items": [{"id": "SKU if known", "name": "Product name", "description": "Short product description if known", "specs": ["short spec 1", "short spec 2"], "quantity": 1, "unitPrice": 100, "imageUrl": ""}]}.',
      'For invoice, documentData must be valid JSON with this shape: {"billTo": {"name": "Customer name", "company": "Company name if known", "address": "Address if known", "email": "Email if known", "taxId": "Tax ID if known"}, "items": [{"id": "SKU if known", "name": "Product name", "description": "Short product description if known", "quantity": 1, "unitPrice": 100}]}.',
      "Use relevant knowledge as the source of truth for product names and prices. Do not invent prices.",
      "If SKU/id is missing from knowledge, omit item.id; the server will use the product name as SKU.",
      "If description or specs are missing from knowledge, do not ask for them and do not block PDF generation.",
      "Only include description or specs when they are grounded in the recent conversation or relevant knowledge; do not invent them.",
      "Do not ask the lead for document ID, issue date, expiry date, invoice number, due date, payment notes, notes, total amount, image URL, SKU, description, or specs. The server fills or omits those fields.",
      "If quantity is not discussed, omit quantity; the server defaults it to 1. Ask for quantity only when the selected product or price depends on quantity.",
      'If customer company is not known, omit customer.company; the server will use the customer name or "Personal".',
      'For invoice, if billTo.company is not known, omit it and the server will reuse the customer name.',
      "For promotional letters, follow the offering letter shape but keep the tone campaign-ready.",
      "When type is generate_pdf, the server will send the PDF document after these messages, so keep the text concise and do not include a link.",
      "For action types none and ask_consent, omit missingFields and documentData.",
      "For collect_missing_fields, include missingFields and omit documentData.",
      "For generate_pdf, include documentType and documentData, and omit missingFields.",
    ].join("\n"),
  ].join("\n\n");
}
