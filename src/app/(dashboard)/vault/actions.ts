"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { generateGeminiText } from "@/lib/ai/gemini";
import { buildAgentReplyPrompt } from "@/lib/ai/reply-prompt";
import { retrieveKnowledge } from "@/lib/ai/vector-store";
import { requireCurrentOrganization } from "@/lib/current-company";
import { indexKnowledgeFileForOrganization } from "@/lib/knowledge-vault";

export type UploadKnowledgeState = {
  status: "idle" | "success" | "error";
  message: string;
};

const languageSchema = z.enum(["Indonesian", "English"]);

const uploadKnowledgeFileSchema = z.object({
  sourceName: z.preprocess((value) => (value === null ? undefined : value), z.string().max(240).optional()),
  file: z.instanceof(File),
});

const agentSettingsSchema = z.object({
  brandVoice: z.string().trim().min(1, "Brand voice is required."),
  replyInstructions: z.string().trim().min(1, "Reply instructions are required."),
  conversationRules: z.string().trim().min(1, "Conversation rules are required."),
  defaultLanguage: languageSchema,
});

const previewSchema = agentSettingsSchema.extend({
  testMessage: z.string().trim().min(1, "Enter a test message before previewing."),
});

export type SaveAgentSettingsState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type PreviewAgentReplyState = {
  status: "idle" | "success" | "error";
  message: string;
  replyText?: string;
  warning?: string;
  retrievedKnowledge?: Array<{
    id: string;
    sourceName: string;
    similarity: number;
  }>;
};

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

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

export async function saveAgentSettings(
  _state: SaveAgentSettingsState,
  formData: FormData,
): Promise<SaveAgentSettingsState> {
  const parsed = agentSettingsSchema.safeParse({
    brandVoice: formValue(formData, "brandVoice"),
    replyInstructions: formValue(formData, "replyInstructions"),
    conversationRules: formValue(formData, "conversationRules"),
    defaultLanguage: formValue(formData, "defaultLanguage"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the agent settings and try again.",
    };
  }

  try {
    const { organization: currentOrganization } = await requireCurrentOrganization();
    const db = requireDb();
    const [organization] = await db
      .update(organizations)
      .set({
        brandVoice: parsed.data.brandVoice,
        replyInstructions: parsed.data.replyInstructions,
        conversationRules: parsed.data.conversationRules,
        defaultLanguage: parsed.data.defaultLanguage,
        updatedAt: sql`now()`,
      })
      .where(eq(organizations.id, currentOrganization.id))
      .returning({ id: organizations.id });

    if (!organization) {
      return { status: "error", message: "Organization not found." };
    }

    revalidatePath("/vault");

    return { status: "success", message: "Agent settings saved." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Agent settings could not be saved.",
    };
  }
}

export async function previewAgentReply(
  _state: PreviewAgentReplyState,
  formData: FormData,
): Promise<PreviewAgentReplyState> {
  const parsed = previewSchema.safeParse({
    brandVoice: formValue(formData, "brandVoice"),
    replyInstructions: formValue(formData, "replyInstructions"),
    conversationRules: formValue(formData, "conversationRules"),
    defaultLanguage: formValue(formData, "defaultLanguage"),
    testMessage: formValue(formData, "testMessage"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the preview input and try again.",
    };
  }

  try {
    const { organization } = await requireCurrentOrganization();
    let warning: string | undefined;
    const knowledgeChunks = await retrieveKnowledge({
      organizationId: organization.id,
      query: parsed.data.testMessage,
      apiKey: organization.geminiApiKey,
      limit: 5,
    }).catch((error) => {
      console.error("Preview knowledge retrieval failed", error);
      warning = "Knowledge retrieval failed, so this preview used no vault context.";
      return [];
    });

    const replyText = await generateGeminiText(
      organization.geminiApiKey,
      buildAgentReplyPrompt({
        organization: {
          ...organization,
          brandVoice: parsed.data.brandVoice,
          replyInstructions: parsed.data.replyInstructions,
          conversationRules: parsed.data.conversationRules,
          defaultLanguage: parsed.data.defaultLanguage,
        },
        lead: {
          name: null,
          phone: null,
          intentScore: 0,
          qualificationStatus: "new",
        },
        knowledgeChunks,
        recentMessages: [{ sender: "user", content: parsed.data.testMessage }],
      }),
    );

    return {
      status: "success",
      message: "Preview generated.",
      replyText,
      warning,
      retrievedKnowledge: knowledgeChunks.map((chunk) => ({
        id: chunk.id,
        sourceName: chunk.sourceName,
        similarity: chunk.similarity,
      })),
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Preview could not be generated.",
    };
  }
}
