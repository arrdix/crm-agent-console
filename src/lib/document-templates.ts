import "server-only";

import { and, desc, eq } from "drizzle-orm";
import { requireDb } from "@/db/require-db";
import { documentTemplates } from "@/db/schema";
import {
  starterDocumentTemplates,
  type StarterDocumentTemplatePreset,
} from "@/lib/template-starters";

export const documentTemplateTypes = [
  "offering_letter",
  "invoice",
  "promotional_letter",
] as const;

export type DocumentTemplateType = (typeof documentTemplateTypes)[number];

export type DocumentTemplateView = {
  id: string;
  organizationId: string;
  documentType: DocumentTemplateType;
  starterTemplateId: string;
  name: string;
  description: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ResolvedDocumentTemplate = {
  documentType: DocumentTemplateType;
  starterTemplateId: string;
  starter: StarterDocumentTemplatePreset;
  templateId: string | null;
  templateName: string;
  isPersisted: boolean;
};

function toView(row: typeof documentTemplates.$inferSelect): DocumentTemplateView {
  return {
    id: row.id,
    organizationId: row.organizationId,
    documentType: row.documentType,
    starterTemplateId: row.starterTemplateId,
    name: row.name,
    description: row.description,
    isDefault: row.isDefault,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function getStarterTemplate(
  documentType: DocumentTemplateType,
  starterTemplateId: string,
): StarterDocumentTemplatePreset | null {
  return (
    starterDocumentTemplates.find(
      (starter) => starter.documentType === documentType && starter.id === starterTemplateId,
    ) ?? null
  );
}

export function getFallbackStarterTemplate(documentType: DocumentTemplateType): StarterDocumentTemplatePreset {
  const starter = starterDocumentTemplates.find((preset) => preset.documentType === documentType);

  if (!starter) {
    throw new Error(`No starter template is configured for ${documentType}.`);
  }

  return starter;
}

export function isKnownDocumentTemplateType(value: string): value is DocumentTemplateType {
  return documentTemplateTypes.includes(value as DocumentTemplateType);
}

export async function listDocumentTemplatesForOrganization(organizationId: string): Promise<DocumentTemplateView[]> {
  const rows = await requireDb()
    .select()
    .from(documentTemplates)
    .where(eq(documentTemplates.organizationId, organizationId))
    .orderBy(desc(documentTemplates.updatedAt), desc(documentTemplates.createdAt));

  return rows.map(toView);
}

export async function getDocumentTemplateForOrganization(input: {
  organizationId: string;
  templateId: string;
}): Promise<DocumentTemplateView | null> {
  const [row] = await requireDb()
    .select()
    .from(documentTemplates)
    .where(and(eq(documentTemplates.organizationId, input.organizationId), eq(documentTemplates.id, input.templateId)))
    .limit(1);

  return row ? toView(row) : null;
}

export async function resolveDefaultDocumentTemplate(input: {
  organizationId: string;
  documentType: DocumentTemplateType;
}): Promise<ResolvedDocumentTemplate> {
  const [row] = await requireDb()
    .select()
    .from(documentTemplates)
    .where(
      and(
        eq(documentTemplates.organizationId, input.organizationId),
        eq(documentTemplates.documentType, input.documentType),
        eq(documentTemplates.isDefault, true),
      ),
    )
    .orderBy(desc(documentTemplates.updatedAt))
    .limit(1);

  if (row) {
    const starter = getStarterTemplate(row.documentType, row.starterTemplateId) ?? getFallbackStarterTemplate(row.documentType);

    return {
      documentType: row.documentType,
      starterTemplateId: starter.id,
      starter,
      templateId: row.id,
      templateName: row.name,
      isPersisted: true,
    };
  }

  const starter = getFallbackStarterTemplate(input.documentType);

  return {
    documentType: input.documentType,
    starterTemplateId: starter.id,
    starter,
    templateId: null,
    templateName: starter.name,
    isPersisted: false,
  };
}
