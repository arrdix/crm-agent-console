import { sql } from "drizzle-orm";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { knowledgeVault } from "@/db/schema";
import { embedGeminiText } from "@/lib/ai/gemini";
import type { KnowledgeType } from "@/lib/knowledge-vault";

const knowledgeTypeValues = ["product", "company", "active_promo"] as const;
const knowledgeTypeSchema = z.enum(knowledgeTypeValues);

const chunkInputSchema = z.object({
  organizationId: z.string().uuid(),
  knowledgeType: knowledgeTypeSchema,
  sourceName: z.string().min(1).max(240),
  text: z.string().min(1),
  apiKey: z.string().min(1),
});

const searchInputSchema = z.object({
  organizationId: z.string().uuid(),
  query: z.string().min(1),
  apiKey: z.string().min(1),
  limit: z.number().int().positive().max(10).default(5),
});

export type RetrievedKnowledgeChunk = {
  id: string;
  knowledgeType: KnowledgeType;
  sourceName: string;
  chunkText: string;
  similarity: number;
};

function chunkText(text: string, chunkSize = 1200, overlap = 160) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const chunks: string[] = [];
  let cursor = 0;

  while (cursor < normalized.length) {
    const chunk = normalized.slice(cursor, cursor + chunkSize).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    cursor += chunkSize - overlap;
  }

  return chunks;
}

function vectorLiteral(values: number[]) {
  return `[${values.map((value) => Number(value).toFixed(8)).join(",")}]`;
}

export async function indexKnowledgeText(input: z.input<typeof chunkInputSchema>) {
  const { organizationId, knowledgeType, sourceName, text, apiKey } = chunkInputSchema.parse(input);
  const db = requireDb();
  const chunks = chunkText(text);

  const inserted = [];

  for (const [index, chunk] of chunks.entries()) {
    const embedding = await embedGeminiText(apiKey, chunk);
    const vectorId = `${organizationId}:${sourceName}:${index}:${crypto.randomUUID()}`;

    const [row] = await db
      .insert(knowledgeVault)
      .values({
        organizationId,
        knowledgeType,
        sourceName,
        vectorId,
        chunkText: chunk,
        embedding,
        metadata: { chunkIndex: index },
      })
      .returning({ id: knowledgeVault.id, vectorId: knowledgeVault.vectorId });

    inserted.push(row);
  }

  return { chunks: inserted.length, vectors: inserted };
}

export async function retrieveKnowledge(input: z.input<typeof searchInputSchema>): Promise<RetrievedKnowledgeChunk[]> {
  const { organizationId, query, apiKey, limit } = searchInputSchema.parse(input);
  const db = requireDb();
  const embedding = await embedGeminiText(apiKey, query);
  const embeddingLiteral = vectorLiteral(embedding);

  const result = await db.execute<RetrievedKnowledgeChunk>(sql`
    select
      id,
      knowledge_type as "knowledgeType",
      source_name as "sourceName",
      chunk_text as "chunkText",
      1 - (embedding <=> ${embeddingLiteral}::vector) as similarity
    from knowledge_vault
    where organization_id = ${organizationId}
    order by embedding <=> ${embeddingLiteral}::vector
    limit ${limit}
  `);

  return Array.from(result);
}
