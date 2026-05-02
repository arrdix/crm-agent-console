"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { requireCurrentOrganization } from "@/lib/current-company";
import { indexKnowledgeFileForOrganization } from "@/lib/knowledge-file-upload";

export type UploadKnowledgeState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type TurnAgentOnlineState = {
  status: "idle" | "success" | "error";
  message: string;
};

const uploadKnowledgeFileSchema = z.object({
  sourceName: z.preprocess((value) => (value === null ? undefined : value), z.string().max(240).optional()),
  file: z.instanceof(File),
});

export async function uploadKnowledgeFile(_state: UploadKnowledgeState, formData: FormData): Promise<UploadKnowledgeState> {
  const { organization } = await requireCurrentOrganization();
  const parsed = uploadKnowledgeFileSchema.safeParse({
    sourceName: formData.get("sourceName"),
    file: formData.get("file"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Choose a valid knowledge file before uploading.",
    };
  }

  try {
    const result = await indexKnowledgeFileForOrganization({
      organizationId: organization.id,
      sourceName: parsed.data.sourceName,
      file: parsed.data.file,
    });
    revalidatePath("/vault");

    return {
      status: "success",
      message: `Indexed ${result.chunks} chunks from ${parsed.data.file.name}.`,
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Knowledge upload failed.",
    };
  }
}

export async function turnAgentOnline(): Promise<TurnAgentOnlineState> {
  try {
    const { organization } = await requireCurrentOrganization();

    if (organization.isAgentOnline) {
      return { status: "success", message: "AI Agent is already online." };
    }

    const [updatedOrganization] = await requireDb()
      .update(organizations)
      .set({
        isAgentOnline: true,
        updatedAt: sql`now()`,
      })
      .where(eq(organizations.id, organization.id))
      .returning({ id: organizations.id });

    if (!updatedOrganization) {
      return { status: "error", message: "Organization not found." };
    }

    revalidatePath("/", "layout");
    revalidatePath("/vault");

    return { status: "success", message: "AI Agent is online." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "AI Agent could not be turned on.",
    };
  }
}
