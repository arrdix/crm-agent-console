import "server-only";

import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { knowledgeVault, organizations } from "@/db/schema";
import { requireGeminiApiKey } from "@/lib/ai/gemini";
import { indexKnowledgeText } from "@/lib/ai/vector-store";

const indexTextInputSchema = z.object({
  organizationId: z.string().uuid(),
  sourceName: z.string().min(1).max(240),
  text: z.string().min(1),
});

export type KnowledgeSourceSummary = {
  sourceName: string;
  chunks: number;
  status: "indexed" | "queued" | "failed";
  indexedAt: string;
};

type KnowledgeSourceRow = {
  sourceName: string;
  chunks: number;
  indexedAt: Date | string;
};

export function normalizeKnowledgeSourceName(sourceName: string) {
  return sourceName.trim().replace(/\s+/g, " ").slice(0, 240);
}

export function normalizeKnowledgeText(text: string) {
  return text.replace(/\u0000/g, "").replace(/\s+/g, " ").trim();
}

export async function listKnowledgeSources(organizationId: string): Promise<KnowledgeSourceSummary[]> {
  const db = requireDb();
  const rows = await db.execute<KnowledgeSourceRow>(sql`
    select
      ${knowledgeVault.sourceName} as "sourceName",
      count(*)::int as "chunks",
      max(${knowledgeVault.createdAt}) as "indexedAt"
    from ${knowledgeVault}
    where ${knowledgeVault.organizationId} = ${organizationId}
    group by ${knowledgeVault.sourceName}
    order by max(${knowledgeVault.createdAt}) desc
  `);

  return Array.from(rows).map((row) => ({
    sourceName: row.sourceName,
    chunks: Number(row.chunks),
    status: "indexed",
    indexedAt: new Date(row.indexedAt).toISOString(),
  }));
}

export async function indexKnowledgeForOrganization(input: z.input<typeof indexTextInputSchema>) {
  const { organizationId, sourceName, text } = indexTextInputSchema.parse({
    ...input,
    sourceName: normalizeKnowledgeSourceName(input.sourceName),
    text: normalizeKnowledgeText(input.text),
  });
  const db = requireDb();
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);

  if (!organization) {
    throw new Error("Organization not found.");
  }

  return indexKnowledgeText({
    organizationId: organization.id,
    sourceName,
    text,
    apiKey: requireGeminiApiKey(),
  });
}
