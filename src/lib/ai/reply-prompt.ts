import type { messages, organizations } from "@/db/schema";
import type { RetrievedKnowledgeChunk } from "@/lib/ai/vector-store";

type AgentOrganization = Pick<
  typeof organizations.$inferSelect,
  "name" | "brandVoice" | "replyInstructions" | "conversationRules" | "defaultLanguage"
>;

type ReplyLead = {
  name: string | null;
  phone: string | null;
  intentScore: number;
  qualificationStatus: string;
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
    "Write the next Telegram reply.",
  ].join("\n\n");
}
