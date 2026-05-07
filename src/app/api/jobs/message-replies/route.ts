import { processNextDueMessageReplyJob } from "@/lib/ai/reply-debounce";

export const runtime = "nodejs";
export const maxDuration = 300;

function isAuthorized(request: Request) {
  const configuredSecret = process.env.CRON_SECRET?.trim();

  if (!configuredSecret) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${configuredSecret}`;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await processNextDueMessageReplyJob();

    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("Message reply worker failed", error);

    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Message reply worker failed.",
      },
      { status: 500 },
    );
  }
}
