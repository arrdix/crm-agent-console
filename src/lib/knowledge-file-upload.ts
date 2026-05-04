import "server-only";

import type { KnowledgeType } from "@/lib/knowledge-vault";
import { indexKnowledgeForOrganization, normalizeKnowledgeSourceName, normalizeKnowledgeText } from "@/lib/knowledge-vault";

const supportedExtensions = new Set(["txt", "md", "pdf", "docx"]);

function getFileExtension(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? "";
}

async function fileToBuffer(file: File) {
  return Buffer.from(await file.arrayBuffer());
}

async function extractPdfText(file: File) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: await file.arrayBuffer() });

  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function extractDocxText(file: File) {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer: await fileToBuffer(file) });
  return result.value;
}

export async function extractKnowledgeFileText(file: File) {
  const extension = getFileExtension(file.name);

  if (!supportedExtensions.has(extension)) {
    throw new Error("Upload a TXT, MD, PDF, or DOCX knowledge file.");
  }

  if (extension === "pdf") {
    return normalizeKnowledgeText(await extractPdfText(file));
  }

  if (extension === "docx") {
    return normalizeKnowledgeText(await extractDocxText(file));
  }

  return normalizeKnowledgeText(await file.text());
}

export async function indexKnowledgeFileForOrganization(input: {
  organizationId: string;
  knowledgeType: KnowledgeType;
  sourceName?: string;
  file: File;
}) {
  const sourceName = normalizeKnowledgeSourceName(input.sourceName || input.file.name);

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
    knowledgeType: input.knowledgeType,
    sourceName,
    text,
  });
}
