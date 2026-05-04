import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { knowledgeVault, organizations } from "@/db/schema";
import { requireGeminiApiKey } from "@/lib/ai/gemini";
import { indexKnowledgeText } from "@/lib/ai/vector-store";

export const knowledgeTypeValues = ["product", "company", "active_promo"] as const;
export const knowledgeTypeSchema = z.enum(knowledgeTypeValues);
export type KnowledgeType = z.infer<typeof knowledgeTypeSchema>;
export const knowledgeTypeLabels: Record<KnowledgeType, string> = {
  product: "Product",
  company: "Company",
  active_promo: "Active Promo",
};

export function knowledgeTypeLabel(type: KnowledgeType) {
  return knowledgeTypeLabels[type];
}

const indexTextInputSchema = z.object({
  organizationId: z.string().uuid(),
  knowledgeType: knowledgeTypeSchema,
  sourceName: z.string().min(1).max(240),
  text: z.string().min(1),
});

const deleteSourceInputSchema = z.object({
  organizationId: z.string().uuid(),
  knowledgeType: knowledgeTypeSchema,
  sourceName: z.string().min(1).max(240),
});

export type KnowledgeSourceSummary = {
  knowledgeType: KnowledgeType;
  sourceName: string;
  chunks: number;
  status: "indexed" | "queued" | "failed";
  indexedAt: string;
};

type KnowledgeSourceRow = {
  knowledgeType: KnowledgeType;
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
      ${knowledgeVault.knowledgeType} as "knowledgeType",
      ${knowledgeVault.sourceName} as "sourceName",
      count(*)::int as "chunks",
      max(${knowledgeVault.createdAt}) as "indexedAt"
    from ${knowledgeVault}
    where ${knowledgeVault.organizationId} = ${organizationId}
    group by ${knowledgeVault.knowledgeType}, ${knowledgeVault.sourceName}
    order by max(${knowledgeVault.createdAt}) desc
  `);

  return Array.from(rows).map((row) => ({
    knowledgeType: row.knowledgeType,
    sourceName: row.sourceName,
    chunks: Number(row.chunks),
    status: "indexed",
    indexedAt: new Date(row.indexedAt).toISOString(),
  }));
}

export async function indexKnowledgeForOrganization(input: z.input<typeof indexTextInputSchema>) {
  const { organizationId, knowledgeType, sourceName, text } = indexTextInputSchema.parse({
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
    knowledgeType,
    sourceName,
    text,
    apiKey: requireGeminiApiKey(),
  });
}

export async function deleteKnowledgeSourceForOrganization(input: z.input<typeof deleteSourceInputSchema>) {
  const { organizationId, knowledgeType, sourceName } = deleteSourceInputSchema.parse({
    ...input,
    sourceName: normalizeKnowledgeSourceName(input.sourceName),
  });
  const db = requireDb();
  const deletedRows = await db
    .delete(knowledgeVault)
    .where(
      and(
        eq(knowledgeVault.organizationId, organizationId),
        eq(knowledgeVault.knowledgeType, knowledgeType),
        eq(knowledgeVault.sourceName, sourceName),
      ),
    )
    .returning({ id: knowledgeVault.id });

  return { deletedCount: deletedRows.length };
}
