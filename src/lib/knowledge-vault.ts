import "server-only";

import { eq, sql } from "drizzle-orm";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { knowledgeVault, organizations } from "@/db/schema";
import { indexKnowledgeText } from "@/lib/ai/vector-store";

const supportedExtensions = new Set(["txt", "md", "pdf", "docx"]);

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

function getFileExtension(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? "";
}

function normalizeSourceName(sourceName: string) {
  return sourceName.trim().replace(/\s+/g, " ").slice(0, 240);
}

function normalizeExtractedText(text: string) {
  return text.replace(/\u0000/g, "").replace(/\s+/g, " ").trim();
}

async function fileToBuffer(file: File) {
  return Buffer.from(await file.arrayBuffer());
}

async function extractPdfText(file: File) {
  const parser = new PDFParse({ data: await file.arrayBuffer() });

  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function extractDocxText(file: File) {
  const result = await mammoth.extractRawText({ buffer: await fileToBuffer(file) });
  return result.value;
}

export async function extractKnowledgeFileText(file: File) {
  const extension = getFileExtension(file.name);

  if (!supportedExtensions.has(extension)) {
    throw new Error("Upload a TXT, MD, PDF, or DOCX knowledge file.");
  }

  if (extension === "pdf") {
    return normalizeExtractedText(await extractPdfText(file));
  }

  if (extension === "docx") {
    return normalizeExtractedText(await extractDocxText(file));
  }

  return normalizeExtractedText(await file.text());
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
    sourceName: normalizeSourceName(input.sourceName),
    text: normalizeExtractedText(input.text),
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
    apiKey: organization.geminiApiKey,
  });
}

export async function indexKnowledgeFileForOrganization(input: { organizationId: string; sourceName?: string; file: File }) {
  const sourceName = normalizeSourceName(input.sourceName || input.file.name);

  if (!sourceName) {
    throw new Error("Knowledge source name is required.");
  }

  if (input.file.size === 0) {
    throw new Error("Knowledge file is empty.");
  }

  const text = await extractKnowledgeFileText(input.file);

  if (!text) {
    throw new Error("No readable text found in the knowledge file.");
  }

  return indexKnowledgeForOrganization({
    organizationId: input.organizationId,
    sourceName,
    text,
  });
}
