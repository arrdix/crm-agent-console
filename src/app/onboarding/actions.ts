"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { getOwnedOrganization, requireCurrentUser } from "@/lib/current-company";
import { setTelegramWebhook } from "@/lib/telegram";

const onboardingSchema = z.object({
  name: z.string().trim().min(1, "Company name is required.").max(160, "Company name is too long."),
  defaultLanguage: z.enum(["Indonesian", "English"]),
  brandVoice: z.string().trim().min(1, "Brand voice is required."),
  replyInstructions: z.string().trim().min(1, "Reply instructions are required."),
  conversationRules: z.string().trim().min(1, "Conversation rules are required."),
  geminiApiKey: z.string().trim().min(1, "Gemini API key is required."),
  telegramBotToken: z.string().trim().min(1, "Telegram bot token is required."),
  telegramWebhookSecret: z.string().trim().min(1, "Telegram webhook secret is required."),
});

export type CreateCompanyState = {
  status: "idle" | "success" | "error";
  message: string;
};

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function buildTelegramWebhookUrl() {
  const appBaseUrl = process.env.APP_BASE_URL?.trim().replace(/\/+$/, "");

  if (!appBaseUrl) {
    return null;
  }

  return `${appBaseUrl}/api/webhooks/telegram`;
}

export async function createCompany(_state: CreateCompanyState, formData: FormData): Promise<CreateCompanyState> {
  const user = await requireCurrentUser();
  const existingOrganization = await getOwnedOrganization(user.id);

  if (existingOrganization) {
    return {
      status: "success",
      message: "Your company is already ready.",
    };
  }

  const parsed = onboardingSchema.safeParse({
    name: formValue(formData, "name"),
    defaultLanguage: formValue(formData, "defaultLanguage"),
    brandVoice: formValue(formData, "brandVoice"),
    replyInstructions: formValue(formData, "replyInstructions"),
    conversationRules: formValue(formData, "conversationRules"),
    geminiApiKey: formValue(formData, "geminiApiKey"),
    telegramBotToken: formValue(formData, "telegramBotToken"),
    telegramWebhookSecret: formValue(formData, "telegramWebhookSecret"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the company details and try again.",
    };
  }

  const db = requireDb();
  const [organization] = await db
    .insert(organizations)
    .values({
      ownerUserId: user.id,
      name: parsed.data.name,
      defaultLanguage: parsed.data.defaultLanguage,
      brandVoice: parsed.data.brandVoice,
      replyInstructions: parsed.data.replyInstructions,
      conversationRules: parsed.data.conversationRules,
      geminiApiKey: parsed.data.geminiApiKey,
      telegramBotToken: parsed.data.telegramBotToken,
      telegramWebhookSecret: parsed.data.telegramWebhookSecret,
    })
    .onConflictDoUpdate({
      target: organizations.ownerUserId,
      set: {
        name: parsed.data.name,
        defaultLanguage: parsed.data.defaultLanguage,
        brandVoice: parsed.data.brandVoice,
        replyInstructions: parsed.data.replyInstructions,
        conversationRules: parsed.data.conversationRules,
        geminiApiKey: parsed.data.geminiApiKey,
        telegramBotToken: parsed.data.telegramBotToken,
        telegramWebhookSecret: parsed.data.telegramWebhookSecret,
      },
    })
    .returning({ id: organizations.id });

  if (!organization) {
    return {
      status: "error",
      message: "Company setup could not be completed.",
    };
  }

  await db.update(organizations).set({ ownerUserId: user.id }).where(eq(organizations.id, organization.id));

  const webhookUrl = buildTelegramWebhookUrl();

  if (!webhookUrl) {
    return {
      status: "error",
      message: "Company settings were saved, but Telegram webhook registration failed: APP_BASE_URL is not configured.",
    };
  }

  const webhookResult = await setTelegramWebhook(
    parsed.data.telegramBotToken,
    webhookUrl,
    parsed.data.telegramWebhookSecret,
  );

  if (!webhookResult.ok) {
    return {
      status: "error",
      message: `Company settings were saved, but Telegram webhook registration failed: ${webhookResult.error}`,
    };
  }

  return {
    status: "success",
    message: "Your AI agent is ready.",
  };
}
