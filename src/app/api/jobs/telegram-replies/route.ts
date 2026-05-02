import type { NextRequest } from "next/server";
import { processNextDueTelegramReplyJob } from "@/lib/ai/reply-debounce";

export const runtime = "nodejs";
export const maxDuration = 300;

function cronSecret() {
  return process.env.CRON_SECRET?.trim() ?? "";
}

function isAuthorized(request: NextRequest) {
  const secret = cronSecret();

  if (!secret) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await processNextDueTelegramReplyJob();

    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("Telegram reply worker failed", error);

    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Telegram reply worker failed.",
      },
      { status: 500 },
    );
  }
}
