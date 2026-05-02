"use client";

import { Activity, AlertTriangle, CheckCircle2, Clock3, ExternalLink, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import type { PipelineTraceRunView, PipelineTraceStepView } from "@/lib/pipeline-traces";
import { actionLog, cn } from "@/lib/utils";

type TracesViewProps = {
  runs: PipelineTraceRunView[];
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

function StatusIcon({ status }: { status: PipelineTraceRunView["status"] | PipelineTraceStepView["status"] }) {
  if (status === "success") {
    return <CheckCircle2 className="size-3.5 text-[var(--success)]" />;
  }

  if (status === "failed") {
    return <AlertTriangle className="size-3.5 text-[var(--error)]" />;
  }

  return <Clock3 className="size-3.5 text-[var(--text-subtle)]" />;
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

export function TracesView({ runs }: TracesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedRunId, setSelectedRunId] = useState(runs[0]?.id ?? null);
  const runParam = searchParams.get("run");
  const validRunParam = runParam && runs.some((run) => run.id === runParam) ? runParam : null;
  const selectedRun = runs.find((run) => run.id === (validRunParam ?? selectedRunId)) ?? runs[0];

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
          {runs.map((run) => (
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
                <Badge tone={statusTone(run.status)}>{formatLabel(run.status)}</Badge>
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
              <Badge tone={statusTone(selectedRun.status)}>{formatLabel(selectedRun.status)}</Badge>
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

        <div className="mt-4 space-y-3">
          {selectedRun.steps.map((step) => (
            <Card key={step.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <StatusIcon status={step.status} />
                  <p className="truncate text-xs font-semibold text-[var(--text)]">{formatLabel(step.stepName)}</p>
                </div>
                <div className="flex items-center gap-3 text-[12px] text-[var(--text-muted)]">
                  {step.model ? <span>{step.model}</span> : null}
                  <span>{formatDuration(step.durationMs)}</span>
                  <Badge tone={statusTone(step.status)}>{formatLabel(step.status)}</Badge>
                </div>
              </div>
              {step.errorSummary ? (
                <p className="mt-3 rounded-md bg-[var(--error-soft)] px-3 py-2 text-[12px] text-[var(--error)]">
                  {step.errorSummary}
                </p>
              ) : null}
              <div className="mt-3">
                <MetadataBlock metadata={step.metadata} />
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
