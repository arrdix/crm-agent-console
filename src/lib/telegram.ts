export type TelegramWebhookResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
    };

export async function sendTelegramMessage(botToken: string, chatId: number, text: string) {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
    }),
  });

  if (!response.ok) {
    console.error(`Telegram sendMessage failed with status ${response.status}`, await response.text());

    return false;
  }

  return true;
}

export async function sendTelegramDocument(
  botToken: string,
  chatId: number,
  document: Buffer,
  filename: string,
  caption?: string,
) {
  const body = new FormData();
  const file = new Blob([new Uint8Array(document)], { type: "application/pdf" });

  body.append("chat_id", chatId.toString());
  body.append("document", file, filename);

  if (caption) {
    body.append("caption", caption);
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
    method: "POST",
    body,
  });

  if (!response.ok) {
    console.error(`Telegram sendDocument failed with status ${response.status}`, await response.text());

    return false;
  }

  const result = (await response.json()) as {
    ok?: boolean;
    result?: {
      message_id?: number;
      document?: {
        file_id?: string;
        file_unique_id?: string;
      };
    };
  };

  if (!result.ok) {
    console.error("Telegram sendDocument was not accepted", result);

    return false;
  }

  return {
    messageId: result.result?.message_id ?? null,
    fileId: result.result?.document?.file_id ?? null,
    fileUniqueId: result.result?.document?.file_unique_id ?? null,
  };
}

export async function setTelegramWebhook(
  botToken: string,
  webhookUrl: string,
  secretToken: string,
): Promise<TelegramWebhookResult> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        url: webhookUrl,
        secret_token: secretToken,
      }),
    });

    if (!response.ok) {
      const message = await response.text();

      console.error(`Telegram setWebhook failed with status ${response.status}`, message);

      return {
        ok: false,
        error: message || `Telegram setWebhook failed with status ${response.status}.`,
      };
    }

    const result = (await response.json()) as { ok?: boolean; description?: string };

    if (!result.ok) {
      return {
        ok: false,
        error: result.description || "Telegram setWebhook was not accepted.",
      };
    }

    return { ok: true };
  } catch (error) {
    console.error("Telegram setWebhook failed", error);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Telegram setWebhook failed.",
    };
  }
}
