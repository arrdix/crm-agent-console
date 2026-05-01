import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { APP_BASE_URL } from "@/lib/app-config";
import { requireCurrentOrganization } from "@/lib/current-company";
import { recordIntegrationHealthEvent } from "@/lib/integration-health";
import { setTelegramWebhook } from "@/lib/telegram";

function buildTelegramWebhookUrl() {
  const appBaseUrl = APP_BASE_URL.trim().replace(/\/+$/, "");

  if (!appBaseUrl) {
    return null;
  }

  return `${appBaseUrl}/api/webhooks/telegram`;
}

async function recordTelegramWebhookHealth(input: {
  organizationId: string;
  status: "success" | "failed";
  errorSummary?: string;
  webhookUrlConfigured: boolean;
}) {
  try {
    await recordIntegrationHealthEvent({
      organizationId: input.organizationId,
      service: "telegram_webhook",
      operation: "setWebhook",
      status: input.status,
      errorSummary: input.errorSummary,
      metadata: {
        webhookUrlConfigured: input.webhookUrlConfigured,
      },
    });
  } catch (error) {
    console.error("Telegram webhook health event recording failed", error);
  }
}

export default async function DashboardGroupLayout({ children }: { children: ReactNode }) {
  const { organization, user } = await requireCurrentOrganization();

  async function signOutUser() {
    "use server";

    await signOut({ redirectTo: "/signin" });
  }

  async function reregisterTelegramWebhook() {
    "use server";

    const { organization: currentOrganization } = await requireCurrentOrganization();
    const webhookUrl = buildTelegramWebhookUrl();

    if (!webhookUrl) {
      await recordTelegramWebhookHealth({
        organizationId: currentOrganization.id,
        status: "failed",
        errorSummary: "APP_BASE_URL is not configured.",
        webhookUrlConfigured: false,
      });

      return {
        status: "error" as const,
        message: "APP_BASE_URL is not configured.",
      };
    }

    const result = await setTelegramWebhook(
      currentOrganization.telegramBotToken,
      webhookUrl,
      currentOrganization.telegramWebhookSecret,
    );

    if (!result.ok) {
      await recordTelegramWebhookHealth({
        organizationId: currentOrganization.id,
        status: "failed",
        errorSummary: result.error,
        webhookUrlConfigured: true,
      });

      return {
        status: "error" as const,
        message: result.error,
      };
    }

    await recordTelegramWebhookHealth({
      organizationId: currentOrganization.id,
      status: "success",
      webhookUrlConfigured: true,
    });

    return {
      status: "success" as const,
      message: "Telegram webhook registered.",
    };
  }

  return (
    <DashboardShell
      action={signOutUser}
      reregisterTelegramWebhookAction={reregisterTelegramWebhook}
      organization={{ name: organization.name }}
      user={{ name: user.name, email: user.email }}
    >
      {children}
    </DashboardShell>
  );
}
