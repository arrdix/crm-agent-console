"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Bot, CheckCircle2, LogOut, MessageCircle, QrCode, RefreshCw, Send, Smartphone } from "lucide-react";
import {
  connectTelegram,
  disconnectWhatsApp,
  expireWhatsAppLogin,
  type IntegrationActionState,
  type WhatsAppLoginSnapshot,
  pollWhatsAppLogin,
  refreshWhatsAppStatus,
  startWhatsAppLogin,
} from "@/app/(dashboard)/integrations/actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { InfoHint } from "@/components/ui/info-hint";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionHeader } from "@/components/ui/section-header";

type ConnectionStatus = "disconnected" | "connecting" | "waiting_for_scan" | "connected" | "failed";

type ConnectionView = {
  status: ConnectionStatus;
  displayName: string | null;
  externalId: string | null;
  metadata: Record<string, unknown>;
  lastStatusAt: Date | string | null;
} | null;

type IntegrationsViewProps = {
  telegramConnection: ConnectionView;
  whatsappConnection: ConnectionView;
};

const initialIntegrationActionState: IntegrationActionState = {
  status: "idle",
  message: "",
};

const WHATSAPP_POLL_INTERVAL_MS = 5_000;
const WHATSAPP_LOGIN_TIMEOUT_MS = 180_000;

function statusTone(status: ConnectionStatus | undefined) {
  if (status === "connected") {
    return "success";
  }

  if (status === "waiting_for_scan" || status === "connecting") {
    return "warn";
  }

  if (status === "failed") {
    return "error";
  }

  return "muted";
}

function statusLabel(status: ConnectionStatus | undefined) {
  if (status === "waiting_for_scan") {
    return "Waiting for scan";
  }

  if (status === "connected") {
    return "Connected";
  }

  if (status === "connecting") {
    return "Connecting";
  }

  if (status === "failed") {
    return "Failed";
  }

  return "Disconnected";
}

function initialWhatsAppSnapshot(connection: ConnectionView): WhatsAppLoginSnapshot {
  const status = connection?.status ?? "disconnected";
  const expired = connection?.metadata.loginExpired === true;
  const value = connection?.metadata.qr;
  const qr = status === "waiting_for_scan" && !expired && typeof value === "string" ? value : "";

  return {
    status,
    sessionId: connection?.externalId ?? "",
    qr,
    message: expired ? "Login expired. Start again to generate a new QR." : "",
    terminal: status === "connected" || status === "failed" || status === "disconnected" || expired,
    expired,
    lastStatusAt: connection?.lastStatusAt ? new Date(connection.lastStatusAt).toISOString() : null,
  };
}

function isQrImageDataUrl(value: string) {
  return /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(value);
}

function formatLastChecked(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

function ActionStateAlert({ state }: { state: typeof initialIntegrationActionState }) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  return (
    <Alert variant={state.status === "error" ? "destructive" : "default"} className="mt-4">
      {state.message}
    </Alert>
  );
}

export function IntegrationsView({
  telegramConnection,
  whatsappConnection,
}: IntegrationsViewProps) {
  const [telegramState, telegramAction, telegramPending] = useActionState(connectTelegram, initialIntegrationActionState);
  const [whatsappLogin, setWhatsappLogin] = useState(() => initialWhatsAppSnapshot(whatsappConnection));
  const [startPending, setStartPending] = useState(false);
  const [refreshPending, setRefreshPending] = useState(false);
  const [disconnectPending, setDisconnectPending] = useState(false);
  const [dismissedQr, setDismissedQr] = useState("");
  const timeoutRef = useRef<number | null>(null);
  const runPollRef = useRef<() => Promise<void>>(async () => {});
  const loginStartedAtRef = useRef<number | null>(null);
  const pollingActiveRef = useRef(false);
  const autoResumeStartedRef = useRef(false);
  const sessionIdRef = useRef(whatsappLogin.sessionId);
  const qr = whatsappLogin.qr;
  const qrIsImage = isQrImageDataUrl(qr);
  const qrDialogOpen = Boolean(qr) && dismissedQr !== qr;
  const whatsappBusy = startPending || refreshPending || disconnectPending;

  const clearPollTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stopPolling = useCallback(() => {
    pollingActiveRef.current = false;
    loginStartedAtRef.current = null;
    clearPollTimeout();
  }, [clearPollTimeout]);

  const applyWhatsAppSnapshot = useCallback((snapshot: WhatsAppLoginSnapshot) => {
    sessionIdRef.current = snapshot.sessionId;
    setWhatsappLogin(snapshot);

    if (snapshot.terminal || snapshot.status === "failed" || snapshot.status === "connected" || snapshot.status === "disconnected") {
      stopPolling();
    }
  }, [stopPolling]);

  const schedulePoll = useCallback(() => {
    clearPollTimeout();
    timeoutRef.current = window.setTimeout(() => {
      void runPollRef.current();
    }, WHATSAPP_POLL_INTERVAL_MS);
  }, [clearPollTimeout]);

  useEffect(() => {
    runPollRef.current = async () => {
      if (!pollingActiveRef.current) {
        return;
      }

      try {
        if (loginStartedAtRef.current && Date.now() - loginStartedAtRef.current >= WHATSAPP_LOGIN_TIMEOUT_MS) {
          const expired = await expireWhatsAppLogin();

          applyWhatsAppSnapshot(expired);
          return;
        }

        const snapshot = await pollWhatsAppLogin();
        applyWhatsAppSnapshot(snapshot);

        if (!snapshot.terminal && pollingActiveRef.current) {
          schedulePoll();
        }
      } catch (error) {
      applyWhatsAppSnapshot({
        status: "failed",
        sessionId: sessionIdRef.current,
        qr: "",
        message: error instanceof Error ? error.message : "WhatsApp status could not be refreshed.",
          terminal: true,
          expired: false,
          lastStatusAt: new Date().toISOString(),
        });
      }
    };
  }, [applyWhatsAppSnapshot, schedulePoll]);

  const startPolling = useCallback(() => {
    pollingActiveRef.current = true;
    loginStartedAtRef.current = Date.now();
    schedulePoll();
  }, [schedulePoll]);

  useEffect(() => {
    if (autoResumeStartedRef.current) {
      return;
    }

    if (whatsappLogin.status !== "connecting" && whatsappLogin.status !== "waiting_for_scan") {
      return;
    }

    autoResumeStartedRef.current = true;
    pollingActiveRef.current = true;
    loginStartedAtRef.current = Date.now();
    schedulePoll();

    return clearPollTimeout;
  }, [clearPollTimeout, schedulePoll, whatsappLogin.status]);

  useEffect(() => clearPollTimeout, [clearPollTimeout]);

  async function handleStartWhatsApp() {
    setStartPending(true);
    stopPolling();
    setDismissedQr("");

    try {
      const snapshot = await startWhatsAppLogin();
      applyWhatsAppSnapshot(snapshot);

      if (!snapshot.terminal && (snapshot.status === "connecting" || snapshot.status === "waiting_for_scan")) {
        startPolling();
      }
    } finally {
      setStartPending(false);
    }
  }

  async function handleRefreshWhatsApp() {
    setRefreshPending(true);
    setDismissedQr("");

    try {
      const snapshot = await refreshWhatsAppStatus();
      applyWhatsAppSnapshot(snapshot);

      if (!snapshot.terminal && (snapshot.status === "connecting" || snapshot.status === "waiting_for_scan")) {
        startPolling();
      }
    } finally {
      setRefreshPending(false);
    }
  }

  async function handleDisconnectWhatsApp() {
    setDisconnectPending(true);
    stopPolling();
    setDismissedQr("");

    try {
      await disconnectWhatsApp();
      setWhatsappLogin({
        status: "disconnected",
        sessionId: "",
        qr: "",
        message: "WhatsApp disconnected.",
        terminal: true,
        expired: false,
        lastStatusAt: new Date().toISOString(),
      });
      sessionIdRef.current = "";
    } finally {
      setDisconnectPending(false);
    }
  }

  return (
    <div className="h-full overflow-auto px-7 py-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <SectionHeader title="Messaging Channels" subtitle="Connect customer messaging providers for this workspace." subtitleAsHint />
        <div className="hidden items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--text-muted)] md:flex">
          <MessageCircle className="size-4 text-[var(--accent)]" />
          1 bot · 1 session
          <InfoHint content="Each organization can use one Telegram bot and one WhatsApp gateway session." label="Channel limit details" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--accent)]">
                <Send className="size-5" />
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-[var(--text)]">Telegram</h2>
                  <InfoHint content="Registers the bot webhook for inbound messages and document replies." label="Telegram setup details" />
                </div>
              </div>
            </div>
            <Badge tone={statusTone(telegramConnection?.status)}>{statusLabel(telegramConnection?.status)}</Badge>
          </div>

          <form action={telegramAction} className="mt-5 grid gap-4">
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Bot token</Label>
              <Input name="botToken" type="password" placeholder="123456:ABC..." autoComplete="off" />
            </Field>
            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <div className="text-[12px] text-[var(--text-muted)]">
                {telegramConnection?.lastStatusAt
                  ? `Last checked ${formatLastChecked(telegramConnection.lastStatusAt)}`
                  : (
                    <span className="inline-flex items-center gap-1.5">
                      Not connected
                      <InfoHint content="Webhook secret is assigned internally from the organization id." label="Webhook secret details" />
                    </span>
                  )}
              </div>
              <Button type="submit" loading={telegramPending} icon={<Bot className="size-4" />}>
                Connect Telegram
              </Button>
            </div>
          </form>
          <ActionStateAlert state={telegramState} />
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--success)]">
                <Smartphone className="size-5" />
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-[var(--text)]">WhatsApp</h2>
                  <InfoHint content="Start a gateway session, then scan QR when required." label="WhatsApp setup details" />
                </div>
              </div>
            </div>
            <Badge tone={statusTone(whatsappLogin.status)}>{statusLabel(whatsappLogin.status)}</Badge>
          </div>

          <div className="mt-5 grid gap-4">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-4">
              {whatsappLogin.status === "connected" ? (
                <div className="grid gap-2">
                  <Label className="text-[12px] font-medium text-[var(--text-muted)]">Session ID</Label>
                  <Input value={whatsappLogin.sessionId} readOnly className="font-mono text-[12px]" />
                </div>
              ) : qr ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-[var(--text)]">QR ready to scan</p>
                  </div>
                  <QrCode className="size-5 text-[var(--accent)]" />
                </div>
              ) : (
                <div className="flex items-center gap-3 text-[12px] text-[var(--text-muted)]">
                  <CheckCircle2 className="size-4 text-[var(--text-subtle)]" />
                  QR pending
                  <InfoHint content="A QR appears when the gateway returns a waiting-for-scan state." label="QR status details" />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <div className="text-[12px] text-[var(--text-muted)]">
                {whatsappLogin.lastStatusAt ? `Last checked ${formatLastChecked(whatsappLogin.lastStatusAt)}` : "No gateway status yet"}
              </div>
              <div className="flex items-center gap-2">
                {whatsappLogin.status !== "connected" ? (
                  <Button type="button" variant="soft" loading={refreshPending} icon={<RefreshCw className="size-4" />} onClick={() => void handleRefreshWhatsApp()} disabled={whatsappBusy}>
                    Refresh
                  </Button>
                ) : null}
                <Button type="button" variant="ghost" loading={disconnectPending} icon={<LogOut className="size-4" />} onClick={() => void handleDisconnectWhatsApp()} disabled={whatsappBusy}>
                  Logout
                </Button>
                {whatsappLogin.status !== "connected" ? (
                  <Button type="button" loading={startPending} icon={<QrCode className="size-4" />} onClick={() => void handleStartWhatsApp()} disabled={whatsappBusy}>
                    Start
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
          <Dialog
            open={qrDialogOpen}
            onOpenChange={(open) => {
              setDismissedQr(open ? "" : qr);
            }}
          >
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Scan WhatsApp QR</DialogTitle>
                <DialogDescription>Use WhatsApp on your phone to link this organization session.</DialogDescription>
              </DialogHeader>
              <div className="mt-5 flex justify-center">
                {qrIsImage ? (
                  <div className="rounded-md border border-[var(--border)] bg-white p-3">
                    <Image
                      src={qr}
                      alt="WhatsApp session QR code"
                      width={240}
                      height={240}
                      unoptimized
                      className="size-60"
                    />
                  </div>
                ) : (
                  <p className="max-h-72 overflow-auto break-all rounded-md bg-[var(--surface-raised)] p-3 font-mono text-[11px] leading-5 text-[var(--text-muted)]">{qr}</p>
                )}
              </div>
            </DialogContent>
          </Dialog>
          {whatsappLogin.message ? (
            <Alert variant={whatsappLogin.status === "failed" ? "destructive" : whatsappLogin.status === "connected" ? "success" : "default"} className="mt-4">
              {whatsappLogin.message}
            </Alert>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
