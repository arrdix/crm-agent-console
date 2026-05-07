import { and, desc, eq, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { leads, messages, organizations } from "@/db/schema";
import { generateGeminiJson, requireGeminiApiKey } from "@/lib/ai/gemini";
import { traceStep, type PipelineTraceRun } from "@/lib/ai/pipeline-trace";
import { buildAgentReplyPrompt } from "@/lib/ai/reply-prompt";
import { agentReplySchema, type AgentReplyOutput } from "@/lib/ai/reply-output";
import { retrieveKnowledge } from "@/lib/ai/vector-store";
import {
  countUnlockedPillars,
  deriveQualification,
  normalizeQualificationSummary,
  qualificationPillars,
  type QualificationPillarSummary,
  type QualificationSummary,
} from "@/lib/qualification";

const spamCheckSchema = z.object({
  shouldDrop: z.boolean(),
  reason: z.string(),
});

const qualificationPillarSchema = z.object({
  state: z.enum(["unknown", "identified", "negated"]),
  value: z.string().nullable(),
  evidence: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

const qualificationSummarySchema = z.object({
  intent: qualificationPillarSchema,
  budget: qualificationPillarSchema,
  timeline: qualificationPillarSchema,
  authority: qualificationPillarSchema,
  unlockedPillars: z.number().int().min(0).max(4),
  lastEvaluationReason: z.string(),
  legacyStatus: z.string().optional(),
});

const leadExtractionSchema = z.object({
  name: z.string().nullable(),
  phone: z.string().nullable(),
  qualificationSummary: qualificationSummarySchema,
});

export const pipelineInputSchema = z.object({
  organization: z.custom<typeof organizations.$inferSelect>(),
  platform: z.enum(["telegram", "whatsapp"]).default("telegram"),
  externalMessageId: z.string().min(1).optional(),
  externalContactId: z.string().min(1).optional(),
  externalChatId: z.string().min(1).optional(),
  telegramUserId: z.string().min(1).optional(),
  displayName: z.string().nullable(),
  phone: z.string().nullable().optional(),
  messageText: z.string().min(1),
  telegramMessageId: z.number().int().optional(),
  chatId: z.number().int().optional(),
  messageType: z.string().min(1).default("text"),
  occurredAt: z.date().optional(),
  providerMetadata: z.record(z.unknown()).optional(),
});

export type PipelineResult = {
  dropped: boolean;
  reason?: string;
  leadId: string;
  replyMessages?: string[];
  documentAction?: AgentReplyOutput["documentAction"];
};

export type RecordedIncomingMessage = {
  leadId: string;
  wasNewMessage: boolean;
  notification: {
    id: string;
    leadName: string | null;
    preview: string;
    createdAt: string;
  };
};

export type GenerateAgentReplyInput = {
  organization: typeof organizations.$inferSelect;
  leadId: string;
  displayName: string | null;
  queryText: string;
  traceRun?: PipelineTraceRun | null;
};

function hashText(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function mergePillarSummary(
  current: QualificationPillarSummary,
  extracted: QualificationPillarSummary,
  evaluatedAt: string,
): QualificationPillarSummary {
  if (extracted.state === "unknown" && current.state !== "unknown") {
    return current;
  }

  if (extracted.state === "unknown") {
    return {
      state: "unknown",
      value: null,
      evidence: null,
      updatedAt: null,
    };
  }

  return {
    state: extracted.state,
    value: extracted.value,
    evidence: extracted.evidence,
    updatedAt: extracted.updatedAt ?? evaluatedAt,
  };
}

function mergeQualificationSummary(currentInput: unknown, extractedInput: QualificationSummary): QualificationSummary {
  const current = normalizeQualificationSummary(currentInput);
  const extracted = normalizeQualificationSummary(extractedInput);
  const evaluatedAt = new Date().toISOString();
  const merged: QualificationSummary = {
    ...current,
    lastEvaluationReason: extracted.lastEvaluationReason || current.lastEvaluationReason,
  };

  for (const pillar of qualificationPillars) {
    merged[pillar] = mergePillarSummary(current[pillar], extracted[pillar], evaluatedAt);
  }

  if (current.legacyStatus || extracted.legacyStatus) {
    merged.legacyStatus = extracted.legacyStatus ?? current.legacyStatus;
  }

  merged.unlockedPillars = countUnlockedPillars(merged);

  return merged;
}

export async function recordIncomingMessage(
  input: z.input<typeof pipelineInputSchema>,
): Promise<RecordedIncomingMessage> {
  const parsed = pipelineInputSchema.parse(input);
  const db = requireDb();
  const externalContactId = parsed.externalContactId ?? parsed.telegramUserId;
  const externalChatId = parsed.externalChatId ?? parsed.chatId?.toString() ?? externalContactId;
  const legacyTelegramUserId = parsed.telegramUserId ?? externalContactId;
  const externalMessageId =
    parsed.externalMessageId ??
    (parsed.telegramMessageId ? `telegram:${parsed.telegramMessageId}` : undefined);

  if (!externalContactId || !externalChatId || !legacyTelegramUserId) {
    throw new Error("Incoming message is missing platform contact identity.");
  }

  // TODO: Kill Switch should short-circuit AI replies per organization or per lead.
  // TODO: Ghosting Mode should silently store messages without sending a response.

  const [lead] = await db
    .insert(leads)
    .values({
      organizationId: parsed.organization.id,
      telegramUserId: legacyTelegramUserId,
      platform: parsed.platform,
      externalContactId,
      externalChatId,
      displayName: parsed.displayName,
      name: parsed.displayName,
      phone: parsed.phone,
    })
    .onConflictDoUpdate({
      target: [leads.organizationId, leads.platform, leads.externalContactId],
      set: {
        telegramUserId: legacyTelegramUserId,
        externalChatId,
        displayName: parsed.displayName ?? sql`${leads.displayName}`,
        name: parsed.displayName ?? sql`${leads.name}`,
        phone: parsed.phone ?? sql`${leads.phone}`,
        updatedAt: sql`now()`,
      },
    })
    .returning();

  const messageValues = {
    leadId: lead.id,
    organizationId: parsed.organization.id,
    content: parsed.messageText,
    sender: "user" as const,
    platform: parsed.platform,
    externalMessageId,
    externalChatId,
    messageType: parsed.messageType,
    metadata: {
      telegramMessageId: parsed.telegramMessageId,
      chatId: parsed.chatId ?? externalChatId,
      externalContactId,
      externalChatId,
      phone: parsed.phone,
      provider: parsed.platform,
      providerMetadata: parsed.providerMetadata ?? {},
    },
    createdAt: parsed.occurredAt,
  };
  const insertBuilder = db
    .insert(messages)
    .values(messageValues)
    .$dynamic();
  const [message] = externalMessageId
    ? await insertBuilder
        .onConflictDoNothing({
          target: [messages.organizationId, messages.platform, messages.externalMessageId],
        })
        .returning({
          id: messages.id,
          content: messages.content,
          createdAt: messages.createdAt,
        })
    : await insertBuilder.returning({
        id: messages.id,
        content: messages.content,
        createdAt: messages.createdAt,
      });
  const recordedMessage = message ?? (externalMessageId
    ? await db
        .select({
          id: messages.id,
          content: messages.content,
          createdAt: messages.createdAt,
        })
        .from(messages)
        .where(
          and(
            eq(messages.organizationId, parsed.organization.id),
            eq(messages.platform, parsed.platform),
            eq(messages.externalMessageId, externalMessageId),
          ),
        )
        .limit(1)
        .then((rows) => rows[0])
    : null);

  if (!recordedMessage) {
    throw new Error("Incoming message could not be recorded.");
  }

  return {
    leadId: lead.id,
    wasNewMessage: Boolean(message),
    notification: {
      id: recordedMessage.id,
      leadName: lead.name,
      preview: recordedMessage.content,
      createdAt: recordedMessage.createdAt.toISOString(),
    },
  };
}

export async function generateAgentReply(input: GenerateAgentReplyInput): Promise<PipelineResult> {
  const db = requireDb();
  const geminiApiKey = requireGeminiApiKey();

  const [lead] = await db.select().from(leads).where(eq(leads.id, input.leadId)).limit(1);

  if (!lead) {
    throw new Error("Lead not found for agent reply.");
  }

  const recentMessages = await db
    .select({
      sender: messages.sender,
      content: messages.content,
    })
    .from(messages)
    .where(and(eq(messages.organizationId, input.organization.id), eq(messages.leadId, lead.id)))
    .orderBy(desc(messages.createdAt))
    .limit(8);

  // TODO: Move anti-spam into a dedicated pre-DB flow if the product should drop troll messages before storage.
  const spamPrompt = [
    "Classify whether this CRM inbound message should be dropped.",
    "Drop only obvious spam, abuse, bot noise, or trolling.",
    "Do not drop normal greetings, short openers, or early discovery messages; those should be answered.",
    `Message: ${JSON.stringify(input.queryText)}`,
    'JSON shape: {"shouldDrop": boolean, "reason": string}',
  ].join("\n");
  const spamCheck = await traceStep(
    input.traceRun ?? null,
    "spam_check",
    {
      model: "gemini-2.5-flash",
      metadata: {
        promptHash: hashText(spamPrompt),
        messageBatchChars: input.queryText.length,
      },
    },
    () =>
      generateGeminiJson({
        apiKey: geminiApiKey,
        schema: spamCheckSchema,
        prompt: spamPrompt,
      }),
  ).catch((error) => {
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

  const extractionPrompt = [
    "Extract CRM lead fields and update cumulative lead qualification memory from this messaging conversation.",
    "Qualification is based on four pillars: intent, budget, timeline, and authority.",
    "For each pillar, use state identified only when the information is clearly established, negated only when the lead explicitly contradicts prior information, and unknown when it is not present.",
    "Preserve previously identified or negated pillar information unless the latest message explicitly changes it.",
    "Do not calculate intentScore or qualificationStatus. The application will derive those deterministically from unlocked pillars.",
    `Current display name: ${input.displayName ?? "unknown"}`,
    `Current lead qualification summary: ${JSON.stringify(normalizeQualificationSummary(lead.qualificationSummary))}`,
    `Latest message batch: ${JSON.stringify(input.queryText)}`,
    `Recent conversation:\n${recentMessages
      .slice()
      .reverse()
      .map((message) => `${message.sender}: ${message.content}`)
      .join("\n")}`,
    'JSON shape: {"name": string | null, "phone": string | null, "qualificationSummary": {"intent": {"state": "unknown" | "identified" | "negated", "value": string | null, "evidence": string | null, "updatedAt": string | null}, "budget": {"state": "unknown" | "identified" | "negated", "value": string | null, "evidence": string | null, "updatedAt": string | null}, "timeline": {"state": "unknown" | "identified" | "negated", "value": string | null, "evidence": string | null, "updatedAt": string | null}, "authority": {"state": "unknown" | "identified" | "negated", "value": string | null, "evidence": string | null, "updatedAt": string | null}, "unlockedPillars": number, "lastEvaluationReason": string}}',
  ].join("\n");
  const extraction = await traceStep(
    input.traceRun ?? null,
    "lead_extraction",
    {
      model: "gemini-2.5-flash",
      metadata: {
        promptHash: hashText(extractionPrompt),
        recentMessageCount: recentMessages.length,
      },
    },
    () =>
      generateGeminiJson({
        apiKey: geminiApiKey,
        schema: leadExtractionSchema,
        prompt: extractionPrompt,
      }),
  ).catch((error) => {
    console.error("Lead extraction failed; using defaults", error);

    return {
      name: null,
      phone: null,
      qualificationSummary: normalizeQualificationSummary(lead.qualificationSummary),
    };
  });

  const qualificationSummary = mergeQualificationSummary(lead.qualificationSummary, extraction.qualificationSummary);
  const qualification = deriveQualification(qualificationSummary, true);
  qualificationSummary.unlockedPillars = qualification.unlockedPillars;

  const [updatedLead] = await db
    .update(leads)
    .set({
      name: extraction.name ?? lead.name,
      phone: extraction.phone ?? lead.phone,
      intentScore: qualification.intentScore,
      qualificationStatus: qualification.qualificationStatus,
      qualificationSummary,
      updatedAt: sql`now()`,
    })
    .where(eq(leads.id, lead.id))
    .returning();

  const knowledgeChunks = await traceStep(
    input.traceRun ?? null,
    "knowledge_retrieval",
    {
      model: "gemini-embedding-001",
      metadata: {
        queryHash: hashText(input.queryText),
        limit: 5,
      },
    },
    () =>
      retrieveKnowledge({
        organizationId: input.organization.id,
        query: input.queryText,
        apiKey: geminiApiKey,
        limit: 5,
      }),
  ).catch((error) => {
    console.error("Knowledge retrieval failed; continuing without RAG", error);

    return [];
  });

  const replyPrompt = buildAgentReplyPrompt({
    organization: input.organization,
    lead: {
      name: updatedLead.name,
      phone: updatedLead.phone,
      intentScore: updatedLead.intentScore,
      qualificationStatus: updatedLead.qualificationStatus,
      qualificationSummary: normalizeQualificationSummary(updatedLead.qualificationSummary),
    },
    knowledgeChunks,
    recentMessages: recentMessages.reverse(),
  });
  const reply = await traceStep(
    input.traceRun ?? null,
    "reply_generation",
    {
      model: "gemini-2.5-flash",
      metadata: {
        promptHash: hashText(replyPrompt),
        knowledgeChunkIds: knowledgeChunks.map((chunk) => chunk.id),
        knowledgeChunkCount: knowledgeChunks.length,
      },
    },
    () =>
      generateGeminiJson({
        apiKey: geminiApiKey,
        schema: agentReplySchema,
        prompt: replyPrompt,
      }),
  ).catch((error) => {
    console.error("Reply generation failed; using fallback", error);

    return {
      messages: ["Hi! Thanks for reaching out. How can I help you today?"],
      documentAction: { type: "none" as const },
    };
  });

  const replyGeneratedAt = Date.now();

  await db.insert(messages).values(
    reply.messages.map((content, index) => ({
      leadId: lead.id,
      organizationId: input.organization.id,
      content,
      sender: "ai" as const,
      platform: lead.platform,
      externalChatId: lead.externalChatId,
      messageType: "text",
      metadata: {
        model: "gemini-2.5-flash",
        retrievedKnowledgeIds: knowledgeChunks.map((chunk) => chunk.id),
        bubbleIndex: index,
        bubbleCount: reply.messages.length,
      },
      createdAt: new Date(replyGeneratedAt + index),
    })),
  );

  return {
    dropped: false,
    leadId: lead.id,
    replyMessages: reply.messages,
    documentAction: reply.documentAction,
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
