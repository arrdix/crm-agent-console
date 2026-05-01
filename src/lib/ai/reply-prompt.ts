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
  return [
    "You are a Telegram CRM AI agent replying to a lead.",
    `Organization: ${organization.name}`,
    `Brand voice:\n${organization.brandVoice}`,
    `Reply instructions:\n${organization.replyInstructions}`,
    `Conversation rules:\n${organization.conversationRules}`,
    `Default language:\nAlways reply in ${organization.defaultLanguage}.`,
    `Lead:\n${JSON.stringify(lead)}`,
    `Relevant knowledge:\n${knowledgeChunks.map((chunk) => `- ${chunk.chunkText}`).join("\n") || "- No matching knowledge found."}`,
    `Recent conversation:\n${recentMessages.map((message) => `${message.sender}: ${message.content}`).join("\n")}`,
    [
      "Return the next Telegram reply as JSON with this exact shape:",
      '{"messages": ["message bubble 1", "optional message bubble 2"]}',
      "Return 1 or 2 message bubbles.",
      "Use 1 bubble for short acknowledgements, confirmations, or simple one-sentence replies.",
      "Use 2 bubbles only when the reply naturally has two distinct parts, such as answering the lead first and then asking one useful follow-up question.",
      'Do not split tiny replies like "Siap kak, boleh."',
      "Do not return more than 2 bubbles.",
    ].join("\n"),
  ].join("\n\n");
}
