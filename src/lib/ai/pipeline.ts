import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { leads, messages, organizations } from "@/db/schema";
import { generateGeminiJson, generateGeminiText } from "@/lib/ai/gemini";
import { buildAgentReplyPrompt } from "@/lib/ai/reply-prompt";
import { retrieveKnowledge } from "@/lib/ai/vector-store";

const qualificationStatusSchema = z.enum(["new", "qualifying", "qualified", "disqualified", "handoff"]);

const spamCheckSchema = z.object({
  shouldDrop: z.boolean(),
  reason: z.string(),
});

const leadExtractionSchema = z.object({
  name: z.string().nullable(),
  phone: z.string().nullable(),
  intentScore: z.number().int().min(0).max(100),
  qualificationStatus: qualificationStatusSchema,
});

export const pipelineInputSchema = z.object({
  organization: z.custom<typeof organizations.$inferSelect>(),
  telegramUserId: z.string().min(1),
  displayName: z.string().nullable(),
  messageText: z.string().min(1),
  telegramMessageId: z.number().int().optional(),
  chatId: z.number().int(),
});

export type PipelineResult = {
  dropped: boolean;
  reason?: string;
  leadId: string;
  replyText?: string;
};

export type RecordedIncomingMessage = {
  leadId: string;
};

export type GenerateAgentReplyInput = {
  organization: typeof organizations.$inferSelect;
  leadId: string;
  displayName: string | null;
  queryText: string;
};

export async function recordIncomingMessage(
  input: z.input<typeof pipelineInputSchema>,
): Promise<RecordedIncomingMessage> {
  const parsed = pipelineInputSchema.parse(input);
  const db = requireDb();

  // TODO: Kill Switch should short-circuit AI replies per organization or per lead.
  // TODO: Ghosting Mode should silently store messages without sending a response.

  const [lead] = await db
    .insert(leads)
    .values({
      organizationId: parsed.organization.id,
      telegramUserId: parsed.telegramUserId,
      name: parsed.displayName,
    })
    .onConflictDoUpdate({
      target: [leads.organizationId, leads.telegramUserId],
      set: {
        name: parsed.displayName ?? sql`${leads.name}`,
        updatedAt: sql`now()`,
      },
    })
    .returning();

  await db.insert(messages).values({
    leadId: lead.id,
    organizationId: parsed.organization.id,
    content: parsed.messageText,
    sender: "user",
    metadata: {
      telegramMessageId: parsed.telegramMessageId,
      chatId: parsed.chatId,
    },
  });

  return { leadId: lead.id };
}

export async function generateAgentReply(input: GenerateAgentReplyInput): Promise<PipelineResult> {
  const db = requireDb();

  const [lead] = await db.select().from(leads).where(eq(leads.id, input.leadId)).limit(1);

  if (!lead) {
    throw new Error("Lead not found for agent reply.");
  }

  const spamCheck = await generateGeminiJson({
    apiKey: input.organization.geminiApiKey,
    schema: spamCheckSchema,
    prompt: [
      "Classify whether this Telegram CRM inbound message should be dropped.",
      "Drop only obvious spam, abuse, bot noise, or trolling.",
      "Do not drop normal greetings, short openers, or early discovery messages; those should be answered.",
      `Message: ${JSON.stringify(input.queryText)}`,
      'JSON shape: {"shouldDrop": boolean, "reason": string}',
    ].join("\n"),
  }).catch((error) => {
    console.error("Spam check failed; allowing message", error);

    return { shouldDrop: false, reason: "Spam check unavailable." };
  });

  if (spamCheck.shouldDrop) {
    return {
      dropped: true,
      reason: spamCheck.reason,
      leadId: lead.id,
    };
  }

  const extraction = await generateGeminiJson({
    apiKey: input.organization.geminiApiKey,
    schema: leadExtractionSchema,
    prompt: [
      "Extract CRM lead fields from this Telegram message.",
      "Use null when a name or phone is not present. Intent score is 0-100.",
      `Current display name: ${input.displayName ?? "unknown"}`,
      `Message: ${JSON.stringify(input.queryText)}`,
      'JSON shape: {"name": string | null, "phone": string | null, "intentScore": number, "qualificationStatus": "new" | "qualifying" | "qualified" | "disqualified" | "handoff"}',
    ].join("\n"),
  }).catch((error) => {
    console.error("Lead extraction failed; using defaults", error);

    return {
      name: null,
      phone: null,
      intentScore: 10,
      qualificationStatus: "new" as const,
    };
  });

  const [updatedLead] = await db
    .update(leads)
    .set({
      name: extraction.name ?? lead.name,
      phone: extraction.phone ?? lead.phone,
      intentScore: extraction.intentScore,
      qualificationStatus: extraction.qualificationStatus,
      updatedAt: sql`now()`,
    })
    .where(eq(leads.id, lead.id))
    .returning();

  const knowledgeChunks = await retrieveKnowledge({
    organizationId: input.organization.id,
    query: input.queryText,
    apiKey: input.organization.geminiApiKey,
    limit: 5,
  }).catch((error) => {
    console.error("Knowledge retrieval failed; continuing without RAG", error);

    return [];
  });

  const recentMessages = await db
    .select({
      sender: messages.sender,
      content: messages.content,
    })
    .from(messages)
    .where(and(eq(messages.organizationId, input.organization.id), eq(messages.leadId, lead.id)))
    .orderBy(desc(messages.createdAt))
    .limit(8);

  const replyText = await generateGeminiText(
    input.organization.geminiApiKey,
    buildAgentReplyPrompt({
      organization: input.organization,
      lead: {
        name: updatedLead.name,
        phone: updatedLead.phone,
        intentScore: updatedLead.intentScore,
        qualificationStatus: updatedLead.qualificationStatus,
      },
      knowledgeChunks,
      recentMessages: recentMessages.reverse(),
    }),
  ).catch((error) => {
    console.error("Reply generation failed; using fallback", error);

    return "Hi! Thanks for reaching out. How can I help you today?";
  });

  await db.insert(messages).values({
    leadId: lead.id,
    organizationId: input.organization.id,
    content: replyText,
    sender: "ai",
    metadata: {
      model: "gemini-2.5-flash",
      retrievedKnowledgeIds: knowledgeChunks.map((chunk) => chunk.id),
    },
  });

  return {
    dropped: false,
    leadId: lead.id,
    replyText,
  };
}

export async function processIncomingMessage(input: z.input<typeof pipelineInputSchema>): Promise<PipelineResult> {
  const parsed = pipelineInputSchema.parse(input);
  const { leadId } = await recordIncomingMessage(parsed);

  return generateAgentReply({
    organization: parsed.organization,
    leadId,
    displayName: parsed.displayName,
    queryText: parsed.messageText,
  });
}
