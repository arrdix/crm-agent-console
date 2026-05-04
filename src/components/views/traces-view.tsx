"use client";

import { Activity, AlertTriangle, CheckCircle2, Clock3, ExternalLink, Loader2, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Pusher from "pusher-js";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import type { PipelineTraceRunView, PipelineTraceStepView } from "@/lib/pipeline-traces";
import { actionLog, cn } from "@/lib/utils";

type TracesViewProps = {
  organizationId: string;
  runs: PipelineTraceRunView[];
};

const POLL_INTERVAL_MS = 15_000;
const PUSHER_NEW_TRACE_EVENT = "trace:new";
const TERMINAL_RUN_STATUSES = new Set<PipelineTraceRunView["status"]>(["success", "failed", "dropped"]);

type TraceRunResponse =
  | {
      ok: true;
      run: PipelineTraceRunView;
    }
  | {
      ok: false;
      error: string;
    };

const STEP_DETAILS: Record<string, { label: string; description: string }> = {
  message_received: {
    label: "Message received",
    description: "Telegram sent the inbound message to Aura.",
  },
  debounce_wait: {
    label: "Waited for follow-ups",
    description: "Aura held the reply briefly so nearby messages could be answered together.",
  },
  reply_job_claim: {
    label: "Reply job claimed",
    description: "A worker picked up the due Telegram reply job.",
  },
  reply_job_load: {
    label: "Conversation loaded",
    description: "Aura gathered the unanswered Telegram messages for this lead.",
  },
  spam_check: {
    label: "Spam checked",
    description: "The agent decided whether the message should receive a reply.",
  },
  lead_extraction: {
    label: "Lead details updated",
    description: "The agent refreshed name, phone, and qualification signals.",
  },
  knowledge_retrieval: {
    label: "Knowledge searched",
    description: "Aura looked up matching Knowledge Vault content for the reply.",
  },
  reply_generation: {
    label: "Reply drafted",
    description: "The agent wrote the Telegram response.",
  },
  telegram_send: {
    label: "Reply sent",
    description: "Aura delivered the generated message back through Telegram.",
  },
  offer_pdf_generation: {
    label: "Offer PDF prepared",
    description: "Aura generated and delivered the offer document.",
  },
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function formatDuration(durationMs: number | null) {
  if (durationMs === null) {
    return "Running";
  }

  if (durationMs < 1000) {
    return `${durationMs} ms`;
  }

  return `${(durationMs / 1000).toFixed(1)} s`;
}

function formatLabel(value: string) {
  return value
    .split("_")
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function stepDetails(stepName: string) {
  return STEP_DETAILS[stepName] ?? { label: formatLabel(stepName), description: "Aura completed this pipeline step." };
}

function statusTone(status: PipelineTraceRunView["status"] | PipelineTraceStepView["status"]) {
  if (status === "success") {
    return "success";
  }

  if (status === "failed") {
    return "error";
  }

  if (status === "dropped") {
    return "warn";
  }

  return "muted";
}

function statusText(status: PipelineTraceRunView["status"] | PipelineTraceStepView["status"]) {
  if (status === "running") {
    return "In progress";
  }

  if (status === "success") {
    return "Done";
  }

  if (status === "failed") {
    return "Failed";
  }

  if (status === "dropped") {
    return "Dropped";
  }

  return "Skipped";
}

function StatusIcon({ status }: { status: PipelineTraceRunView["status"] | PipelineTraceStepView["status"] }) {
  if (status === "running") {
    return <Loader2 className="size-3.5 animate-spin text-[var(--accent)]" />;
  }

  if (status === "success") {
    return <CheckCircle2 className="size-3.5 text-[var(--success)]" />;
  }

  if (status === "failed") {
    return <AlertTriangle className="size-3.5 text-[var(--error)]" />;
  }

  return <Clock3 className="size-3.5 text-[var(--text-subtle)]" />;
}

function isTraceRun(value: unknown): value is PipelineTraceRunView {
  if (!value || typeof value !== "object") {
    return false;
  }

  const run = value as Partial<PipelineTraceRunView>;

  return (
    typeof run.id === "string" &&
    (typeof run.leadId === "string" || run.leadId === null) &&
    typeof run.leadName === "string" &&
    typeof run.trigger === "string" &&
    (run.status === "running" || run.status === "success" || run.status === "failed" || run.status === "dropped") &&
    (typeof run.durationMs === "number" || run.durationMs === null) &&
    (typeof run.inputSummary === "string" || run.inputSummary === null) &&
    (typeof run.outputSummary === "string" || run.outputSummary === null) &&
    (typeof run.errorSummary === "string" || run.errorSummary === null) &&
    typeof run.startedAt === "string" &&
    (typeof run.completedAt === "string" || run.completedAt === null) &&
    Array.isArray(run.steps)
  );
}

function mergeTraceRun(runs: PipelineTraceRunView[], nextRun: PipelineTraceRunView) {
  const existingIndex = runs.findIndex((run) => run.id === nextRun.id);
  const mergedRuns =
    existingIndex >= 0
      ? runs.map((run) => (run.id === nextRun.id ? nextRun : run))
      : [nextRun, ...runs];

  return mergedRuns.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

function MetadataBlock({ metadata }: { metadata: Record<string, unknown> }) {
  const entries = Object.entries(metadata);

  if (entries.length === 0) {
    return <p className="text-[12px] text-[var(--text-subtle)]">No metadata recorded.</p>;
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {entries.map(([key, value]) => (
        <div key={key} className="min-w-0 rounded-md bg-[var(--surface-raised)] px-3 py-2">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-subtle)]">{formatLabel(key)}</p>
          <p className="mt-1 break-words text-[12px] leading-5 text-[var(--text-muted)]">
            {typeof value === "string" || typeof value === "number" || typeof value === "boolean"
              ? String(value)
              : JSON.stringify(value)}
          </p>
        </div>
      ))}
    </div>
  );
}

export function TracesView({ organizationId, runs }: TracesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [traceRuns, setTraceRuns] = useState(runs);
  const [selectedRunId, setSelectedRunId] = useState(runs[0]?.id ?? null);
  const runParam = searchParams.get("run");
  const validRunParam = runParam && traceRuns.some((run) => run.id === runParam) ? runParam : null;
  const selectedRun = traceRuns.find((run) => run.id === (validRunParam ?? selectedRunId)) ?? traceRuns[0];
  const selectedRunIsActive = selectedRun ? !TERMINAL_RUN_STATUSES.has(selectedRun.status) : false;
  const runningStepId = selectedRun?.steps.find((step) => step.status === "running")?.id ?? null;

  useEffect(() => {
    let active = true;

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
    const pusher =
      pusherKey && pusherCluster
        ? new Pusher(pusherKey, {
            cluster: pusherCluster,
            channelAuthorization: {
              endpoint: "/api/pusher/auth",
              transport: "ajax",
            },
          })
        : null;

    if (!pusher) {
      return;
    }

    const channel = pusher.subscribe(`private-org-${organizationId}`);

    channel.bind(PUSHER_NEW_TRACE_EVENT, (value: unknown) => {
      if (!active || !isTraceRun(value)) {
        return;
      }

      setTraceRuns((currentRuns) => mergeTraceRun(currentRuns, value));
      setSelectedRunId((currentSelectedRunId) => currentSelectedRunId ?? value.id);
    });

    return () => {
      active = false;
      pusher.unsubscribe(`private-org-${organizationId}`);
      pusher.disconnect();
    };
  }, [organizationId]);

  useEffect(() => {
    if (!selectedRun || !selectedRunIsActive) {
      return;
    }

    let timeout: ReturnType<typeof setTimeout> | null = null;
    let polling = false;
    const controller = new AbortController();

    function stopPolling() {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }
    }

    function scheduleNextPoll() {
      if (document.visibilityState !== "visible") {
        return;
      }

      stopPolling();
      timeout = setTimeout(pollSelectedRun, POLL_INTERVAL_MS);
    }

    async function pollSelectedRun() {
      if (polling || document.visibilityState !== "visible") {
        scheduleNextPoll();
        return;
      }

      polling = true;

      let shouldContinuePolling = true;

      try {
        const response = await fetch(`/api/traces/${encodeURIComponent(selectedRun.id)}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as TraceRunResponse;

        if (!payload.ok) {
          return;
        }

        setTraceRuns((currentRuns) => mergeTraceRun(currentRuns, payload.run));

        if (TERMINAL_RUN_STATUSES.has(payload.run.status)) {
          shouldContinuePolling = false;
          stopPolling();
          return;
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error("Trace polling failed", error);
        }
      } finally {
        polling = false;

        if (shouldContinuePolling) {
          scheduleNextPoll();
        }
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        scheduleNextPoll();
      } else {
        stopPolling();
      }
    }

    scheduleNextPoll();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      controller.abort();
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [selectedRun, selectedRunIsActive]);

  if (!selectedRun) {
    return (
      <div className="h-full overflow-auto p-6">
        <EmptyState
          title="No pipeline traces"
          description="Telegram AI reply traces will appear here after new inbound messages are processed."
        />
      </div>
    );
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-[390px_minmax(0,1fr)] overflow-hidden max-[1100px]:grid-cols-1">
      <aside className="min-h-0 overflow-y-auto border-r border-[var(--border)] bg-[var(--app-bg)] p-4 max-[1100px]:max-h-[320px] max-[1100px]:border-b max-[1100px]:border-r-0">
        <div className="mb-4">
          <h2 className="text-[14px] font-semibold text-[var(--text)]">Pipeline Traces</h2>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">Recent production Telegram reply runs</p>
        </div>
        <div className="space-y-2">
          {traceRuns.map((run) => (
            <Button
              key={run.id}
              variant="ghost"
              onClick={() => {
                actionLog();
                setSelectedRunId(run.id);
                router.replace(`/traces?run=${encodeURIComponent(run.id)}`, { scroll: false });
              }}
              className={cn(
                "block w-full rounded-md border p-3 text-left",
                run.id === selectedRun.id
                  ? "border-[var(--accent-border)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 truncate text-xs font-semibold text-[var(--text)]">{run.leadName}</p>
                <Badge tone={statusTone(run.status)}>{statusText(run.status)}</Badge>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[12px] text-[var(--text-muted)]">
                <span>{formatDateTime(run.startedAt)}</span>
                <span>{formatDuration(run.durationMs)}</span>
              </div>
              <p className="mt-2 truncate text-[12px] text-[var(--text-subtle)]">{run.inputSummary}</p>
            </Button>
          ))}
        </div>
      </aside>

      <section className="min-h-0 overflow-y-auto bg-[var(--app-bg)] p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-[var(--accent)]" />
              <h2 className="text-sm font-semibold text-[var(--text)]">{selectedRun.leadName}</h2>
              <Badge tone={statusTone(selectedRun.status)}>{statusText(selectedRun.status)}</Badge>
            </div>
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
              {formatLabel(selectedRun.trigger)} · {formatDateTime(selectedRun.startedAt)}
            </p>
          </div>
          {selectedRun.leadId ? (
            <Link href="/inbox" onClick={actionLog}>
              <Button variant="soft" icon={<ExternalLink className="size-3.5" />}>
                Open Inbox
              </Button>
            </Link>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <Card className="p-4">
            <p className="text-[12px] text-[var(--text-muted)]">Duration</p>
            <p className="mt-1 text-lg font-semibold text-[var(--text)]">{formatDuration(selectedRun.durationMs)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[12px] text-[var(--text-muted)]">Steps</p>
            <p className="mt-1 text-lg font-semibold text-[var(--text)]">{selectedRun.steps.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[12px] text-[var(--text-muted)]">Completed</p>
            <p className="mt-1 text-lg font-semibold text-[var(--text)]">
              {selectedRun.completedAt ? formatDateTime(selectedRun.completedAt) : "Running"}
            </p>
          </Card>
        </div>

        <Card className="mt-4 p-5">
          <SectionHeader title="Run Summary" action={<Timer className="size-4 text-[var(--accent)]" />} />
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-subtle)]">Input</p>
              <p className="mt-1 break-words text-xs leading-5 text-[var(--text-muted)]">
                {selectedRun.inputSummary ?? "No input summary recorded."}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-subtle)]">Output</p>
              <p className="mt-1 break-words text-xs leading-5 text-[var(--text-muted)]">
                {selectedRun.outputSummary ?? "No output summary recorded."}
              </p>
            </div>
          </div>
          {selectedRun.errorSummary ? (
            <p className="mt-3 rounded-md bg-[var(--error-soft)] px-3 py-2 text-[12px] text-[var(--error)]">
              {selectedRun.errorSummary}
            </p>
          ) : null}
        </Card>

        <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="space-y-1">
            {selectedRun.steps.map((step, index) => {
              const details = stepDetails(step.stepName);
              const isCurrent =
                step.status === "running" ||
                (selectedRun.status === "running" && !runningStepId && index === selectedRun.steps.length - 1);

              return (
                <div
                  key={step.id}
                  className={cn(
                    "relative grid gap-3 rounded-md px-3 py-3 sm:grid-cols-[22px_minmax(0,1fr)]",
                    isCurrent ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent-border)]" : "hover:bg-[var(--surface-hover)]",
                  )}
                >
                  <div className="relative flex justify-center pt-0.5">
                    {index < selectedRun.steps.length - 1 ? (
                      <span className="absolute top-6 h-[calc(100%+0.25rem)] w-px bg-[var(--border)]" />
                    ) : null}
                    <span
                      className={cn(
                        "relative z-10 flex size-6 items-center justify-center rounded-full bg-[var(--surface-raised)] ring-1 ring-[var(--border)]",
                        isCurrent && "bg-[var(--accent-soft)] ring-[var(--accent-border)]",
                      )}
                    >
                      <StatusIcon status={step.status} />
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--text)]">{details.label}</p>
                        <p className="mt-0.5 max-w-[62ch] text-[12px] leading-5 text-[var(--text-muted)]">
                          {details.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-[12px] text-[var(--text-subtle)]">
                        {step.model ? <span className="hidden sm:inline">{step.model}</span> : null}
                        <span>{formatDuration(step.durationMs)}</span>
                        <Badge tone={statusTone(step.status)}>{statusText(step.status)}</Badge>
                      </div>
                    </div>

                    {step.errorSummary ? (
                      <p className="mt-3 rounded-md bg-[var(--error-soft)] px-3 py-2 text-[12px] text-[var(--error)]">
                        {step.errorSummary}
                      </p>
                    ) : null}

                    <div className="mt-3 opacity-80">
                      <MetadataBlock metadata={step.metadata} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
