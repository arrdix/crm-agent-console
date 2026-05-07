"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { getOwnedOrganization, requireCurrentUser } from "@/lib/current-company";

const onboardingSchema = z.object({
  name: z.string().trim().min(1, "Company name is required.").max(160, "Company name is too long."),
  defaultLanguage: z.enum(["Indonesian", "English"]),
  brandVoice: z.string().trim().min(1, "Brand voice is required."),
  replyInstructions: z.string().trim().min(1, "Reply instructions are required."),
  conversationRules: z.string().trim().min(1, "Conversation rules are required."),
});

export type CreateCompanyState = {
  status: "idle" | "success" | "error";
  message: string;
};

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createCompany(_state: CreateCompanyState, formData: FormData): Promise<CreateCompanyState> {
  const user = await requireCurrentUser();
  const existingOrganization = await getOwnedOrganization(user.id);

  if (existingOrganization) {
    redirect("/dashboard");
  }

  const parsed = onboardingSchema.safeParse({
    name: formValue(formData, "name"),
    defaultLanguage: formValue(formData, "defaultLanguage"),
    brandVoice: formValue(formData, "brandVoice"),
    replyInstructions: formValue(formData, "replyInstructions"),
    conversationRules: formValue(formData, "conversationRules"),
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
      isAgentOnline: false,
      defaultLanguage: parsed.data.defaultLanguage,
      brandVoice: parsed.data.brandVoice,
      replyInstructions: parsed.data.replyInstructions,
      conversationRules: parsed.data.conversationRules,
      telegramBotToken: null,
      telegramWebhookSecret: null,
      hasCompletedOnboarding: false,
    })
    .onConflictDoUpdate({
      target: organizations.ownerUserId,
      set: {
        name: parsed.data.name,
        isAgentOnline: false,
        defaultLanguage: parsed.data.defaultLanguage,
        brandVoice: parsed.data.brandVoice,
        replyInstructions: parsed.data.replyInstructions,
        conversationRules: parsed.data.conversationRules,
        hasCompletedOnboarding: false,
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

  return {
    status: "success",
    message: "Your company console is ready.",
  };
}
