import "server-only";

import Pusher from "pusher";
import type { PipelineTraceRunView } from "@/lib/pipeline-traces";

export type MessageNotificationPayload = {
  id: string;
  leadName: string | null;
  preview: string;
  createdAt: string;
};

export type TraceRunNotificationPayload = PipelineTraceRunView;

const PUSHER_EVENT_NEW_MESSAGE = "message:new";
export const PUSHER_EVENT_NEW_TRACE_RUN = "trace:new";
let missingConfigLogged = false;
let pusherClient: Pusher | null | undefined;

function getPusherClient() {
  if (pusherClient !== undefined) {
    return pusherClient;
  }

  const appId = process.env.PUSHER_APP_ID?.trim();
  const key = process.env.NEXT_PUBLIC_PUSHER_KEY?.trim();
  const secret = process.env.PUSHER_SECRET?.trim();
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER?.trim();

  if (!appId || !key || !secret || !cluster) {
    if (process.env.NODE_ENV !== "production" && !missingConfigLogged) {
      console.warn("Pusher is not configured; realtime notifications will use polling fallback.");
      missingConfigLogged = true;
    }

    pusherClient = null;
    return pusherClient;
  }

  pusherClient = new Pusher({
    appId,
    key,
    secret,
    cluster,
    useTLS: true,
  });

  return pusherClient;
}

export function pusherOrganizationChannel(organizationId: string) {
  return `private-org-${organizationId}`;
}

export function authorizePusherChannel(socketId: string, channelName: string) {
  return getPusherClient()?.authorizeChannel(socketId, channelName) ?? null;
}

export async function publishMessageNotification(
  organizationId: string,
  notification: MessageNotificationPayload,
) {
  const client = getPusherClient();

  if (!client) {
    return;
  }

  await client.trigger(pusherOrganizationChannel(organizationId), PUSHER_EVENT_NEW_MESSAGE, notification);
}

export async function publishTraceRunNotification(
  organizationId: string,
  traceRun: TraceRunNotificationPayload,
) {
  const client = getPusherClient();

  if (!client) {
    return;
  }

  await client.trigger(pusherOrganizationChannel(organizationId), PUSHER_EVENT_NEW_TRACE_RUN, traceRun);
}
