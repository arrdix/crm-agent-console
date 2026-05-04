"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { documentTemplates } from "@/db/schema";
import {
  getFallbackStarterTemplate,
  getStarterTemplate,
  isKnownDocumentTemplateType,
  type DocumentTemplateType,
} from "@/lib/document-templates";
import { requireCurrentOrganization } from "@/lib/current-company";

const templateFormSchema = z.object({
  name: z.string().trim().min(1, "Template name is required."),
  description: z.string().trim().optional().default(""),
  documentType: z.string().trim().min(1, "Document type is required."),
  starterTemplateId: z.string().trim().min(1, "Starter template is required."),
  isDefault: z.boolean().default(false),
});

const templateIdSchema = z.string().uuid();

export type TemplateMutationState = {
  status: "idle" | "success" | "error";
  message: string;
  templateId?: string;
};

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function formBoolean(formData: FormData, key: string) {
  const value = formData.get(key);

  return value === "on" || value === "true" || value === "1";
}

function revalidateTemplatePaths(templateId?: string) {
  revalidatePath("/templates");

  if (templateId) {
    revalidatePath(`/templates/${templateId}`);
  }
}

function resolveStarter(documentType: DocumentTemplateType, starterTemplateId: string) {
  return getStarterTemplate(documentType, starterTemplateId) ?? getFallbackStarterTemplate(documentType);
}

export async function createDocumentTemplate(
  _state: TemplateMutationState,
  formData: FormData,
): Promise<TemplateMutationState> {
  const parsed = templateFormSchema.safeParse({
    name: formValue(formData, "name"),
    description: formValue(formData, "description"),
    documentType: formValue(formData, "documentType"),
    starterTemplateId: formValue(formData, "starterTemplateId"),
    isDefault: formBoolean(formData, "isDefault"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the template fields and try again.",
    };
  }

  if (!isKnownDocumentTemplateType(parsed.data.documentType)) {
    return {
      status: "error",
      message: "Unsupported document type.",
    };
  }

  const documentType = parsed.data.documentType;
  const { organization } = await requireCurrentOrganization();
  const starter = resolveStarter(documentType, parsed.data.starterTemplateId);
  const db = requireDb();

  const result = await db.transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx
        .update(documentTemplates)
        .set({ isDefault: false, updatedAt: sql`now()` })
        .where(
          and(
            eq(documentTemplates.organizationId, organization.id),
            eq(documentTemplates.documentType, documentType),
            eq(documentTemplates.isDefault, true),
          ),
        );
    }

    const [created] = await tx
      .insert(documentTemplates)
      .values({
        organizationId: organization.id,
        documentType,
        starterTemplateId: starter.id,
        name: parsed.data.name,
        description: parsed.data.description ?? "",
        isDefault: parsed.data.isDefault,
      })
      .returning({ id: documentTemplates.id });

    return created ?? null;
  });

  if (!result) {
    return {
      status: "error",
      message: "Template could not be created.",
    };
  }

  revalidateTemplatePaths(result.id);

  return {
    status: "success",
    message: "Template created.",
    templateId: result.id,
  };
}

export async function updateDocumentTemplate(
  _state: TemplateMutationState,
  formData: FormData,
): Promise<TemplateMutationState> {
  const templateId = templateIdSchema.safeParse(formValue(formData, "templateId"));

  if (!templateId.success) {
    return {
      status: "error",
      message: "Template id is required.",
    };
  }

  const parsed = templateFormSchema.safeParse({
    name: formValue(formData, "name"),
    description: formValue(formData, "description"),
    documentType: formValue(formData, "documentType"),
    starterTemplateId: formValue(formData, "starterTemplateId"),
    isDefault: formBoolean(formData, "isDefault"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the template fields and try again.",
    };
  }

  if (!isKnownDocumentTemplateType(parsed.data.documentType)) {
    return {
      status: "error",
      message: "Unsupported document type.",
    };
  }

  const documentType = parsed.data.documentType;
  const { organization } = await requireCurrentOrganization();
  const starter = resolveStarter(documentType, parsed.data.starterTemplateId);
  const db = requireDb();

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.id, templateId.data),
          eq(documentTemplates.organizationId, organization.id),
        ),
      )
      .limit(1);

    if (!existing) {
      return null;
    }

    if (parsed.data.isDefault) {
      await tx
        .update(documentTemplates)
        .set({ isDefault: false, updatedAt: sql`now()` })
        .where(
          and(
            eq(documentTemplates.organizationId, organization.id),
            eq(documentTemplates.documentType, documentType),
            eq(documentTemplates.isDefault, true),
          ),
        );
    }

    const [updated] = await tx
      .update(documentTemplates)
      .set({
        documentType,
        starterTemplateId: starter.id,
        name: parsed.data.name,
        description: parsed.data.description ?? "",
        isDefault: parsed.data.isDefault,
        updatedAt: sql`now()`,
      })
      .where(
        and(
          eq(documentTemplates.id, templateId.data),
          eq(documentTemplates.organizationId, organization.id),
        ),
      )
      .returning({ id: documentTemplates.id });

    return updated ?? null;
  });

  if (!result) {
    return {
      status: "error",
      message: "Template not found.",
    };
  }

  revalidateTemplatePaths(result.id);

  return {
    status: "success",
    message: "Template saved.",
    templateId: result.id,
  };
}

export async function duplicateDocumentTemplate(
  _state: TemplateMutationState,
  formData: FormData,
): Promise<TemplateMutationState> {
  const templateId = templateIdSchema.safeParse(formValue(formData, "templateId"));

  if (!templateId.success) {
    return {
      status: "error",
      message: "Template id is required.",
    };
  }

  const { organization } = await requireCurrentOrganization();
  const db = requireDb();
  const [template] = await db
    .select()
    .from(documentTemplates)
    .where(and(eq(documentTemplates.id, templateId.data), eq(documentTemplates.organizationId, organization.id)))
    .limit(1);

  if (!template) {
    return {
      status: "error",
      message: "Template not found.",
    };
  }

  const [duplicate] = await db
    .insert(documentTemplates)
    .values({
      organizationId: organization.id,
      documentType: template.documentType,
      starterTemplateId: template.starterTemplateId,
      name: `${template.name} Copy`,
      description: template.description,
      isDefault: false,
    })
    .returning({ id: documentTemplates.id });

  if (!duplicate) {
    return {
      status: "error",
      message: "Template could not be duplicated.",
    };
  }

  revalidateTemplatePaths(duplicate.id);

  return {
    status: "success",
    message: "Template duplicated.",
    templateId: duplicate.id,
  };
}

export async function deleteDocumentTemplate(
  _state: TemplateMutationState,
  formData: FormData,
): Promise<TemplateMutationState> {
  const templateId = templateIdSchema.safeParse(formValue(formData, "templateId"));

  if (!templateId.success) {
    return {
      status: "error",
      message: "Template id is required.",
    };
  }

  const { organization } = await requireCurrentOrganization();
  const db = requireDb();
  const [deleted] = await db
    .delete(documentTemplates)
    .where(and(eq(documentTemplates.id, templateId.data), eq(documentTemplates.organizationId, organization.id)))
    .returning({ id: documentTemplates.id });

  if (!deleted) {
    return {
      status: "error",
      message: "Template not found.",
    };
  }

  revalidateTemplatePaths();

  return {
    status: "success",
    message: "Template deleted.",
  };
}

export async function setDefaultDocumentTemplate(
  _state: TemplateMutationState,
  formData: FormData,
): Promise<TemplateMutationState> {
  const templateId = templateIdSchema.safeParse(formValue(formData, "templateId"));

  if (!templateId.success) {
    return {
      status: "error",
      message: "Template id is required.",
    };
  }

  const { organization } = await requireCurrentOrganization();
  const db = requireDb();
  const [template] = await db
    .select()
    .from(documentTemplates)
    .where(and(eq(documentTemplates.id, templateId.data), eq(documentTemplates.organizationId, organization.id)))
    .limit(1);

  if (!template) {
    return {
      status: "error",
      message: "Template not found.",
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(documentTemplates)
      .set({ isDefault: false, updatedAt: sql`now()` })
      .where(
        and(
          eq(documentTemplates.organizationId, organization.id),
          eq(documentTemplates.documentType, template.documentType),
          eq(documentTemplates.isDefault, true),
        ),
      );

    await tx
      .update(documentTemplates)
      .set({ isDefault: true, updatedAt: sql`now()` })
      .where(
        and(
          eq(documentTemplates.id, templateId.data),
          eq(documentTemplates.organizationId, organization.id),
        ),
      );
  });

  revalidateTemplatePaths(template.id);

  return {
    status: "success",
    message: "Default template updated.",
    templateId: template.id,
  };
}

export async function duplicateDocumentTemplateForm(formData: FormData) {
  const result = await duplicateDocumentTemplate({ status: "idle", message: "" }, formData);

  if (result.status === "error") {
    throw new Error(result.message);
  }
}

export async function deleteDocumentTemplateForm(formData: FormData) {
  const result = await deleteDocumentTemplate({ status: "idle", message: "" }, formData);

  if (result.status === "error") {
    throw new Error(result.message);
  }
}

export async function setDefaultDocumentTemplateForm(formData: FormData) {
  const result = await setDefaultDocumentTemplate({ status: "idle", message: "" }, formData);

  if (result.status === "error") {
    throw new Error(result.message);
  }
}
