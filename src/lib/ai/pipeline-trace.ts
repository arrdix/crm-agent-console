import "server-only";

import { and, desc, eq, lt } from "drizzle-orm";
import { requireDb } from "@/db/require-db";
import { pipelineRuns, pipelineSteps } from "@/db/schema";

const TRACE_RETENTION_DAYS = 30;
const CLEANUP_THROTTLE_MS = 60 * 60 * 1000;
const MAX_SUMMARY_LENGTH = 500;
const MAX_METADATA_STRING_LENGTH = 240;

let lastCleanupAt = 0;

export type PipelineRunStatus = typeof pipelineRuns.$inferSelect.status;
export type PipelineStepStatus = typeof pipelineSteps.$inferSelect.status;

export type PipelineTraceRun = {
  id: string;
  organizationId: string;
  leadId: string | null;
  startedAt: Date;
};

export type StartPipelineRunInput = {
  organizationId: string;
  leadId: string;
  trigger: string;
  inputSummary?: string;
};

export type FinishPipelineRunInput = {
  status: Exclude<PipelineRunStatus, "running">;
  outputSummary?: string;
  errorSummary?: string;
};

export type TraceStepOptions = {
  model?: string;
  metadata?: Record<string, unknown>;
};

export type RecordCompletedStepOptions = TraceStepOptions & {
  startedAt?: Date;
  completedAt?: Date;
};

function truncateSummary(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  return value.length > MAX_SUMMARY_LENGTH ? `${value.slice(0, MAX_SUMMARY_LENGTH - 1)}…` : value;
}

function summarizeError(error: unknown) {
  if (error instanceof Error) {
    return truncateSummary(error.message);
  }

  if (typeof error === "string") {
    return truncateSummary(error);
  }

  return "Unknown error.";
}

function sanitizeMetadataValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.length > MAX_METADATA_STRING_LENGTH
      ? `${value.slice(0, MAX_METADATA_STRING_LENGTH - 1)}…`
      : value;
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeMetadataValue);
  }

  if (value && typeof value === "object") {
    return sanitizeMetadata(value as Record<string, unknown>);
  }

  return value;
}

function sanitizeMetadata(metadata: Record<string, unknown> | undefined) {
  if (!metadata) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [key, sanitizeMetadataValue(value)]),
  );
}

async function cleanupOldTraceRuns(organizationId: string) {
  const now = Date.now();

  if (now - lastCleanupAt < CLEANUP_THROTTLE_MS) {
    return;
  }

  lastCleanupAt = now;

  try {
    const cutoff = new Date(now - TRACE_RETENTION_DAYS * 24 * 60 * 60 * 1000);

    await requireDb()
      .delete(pipelineRuns)
      .where(and(eq(pipelineRuns.organizationId, organizationId), lt(pipelineRuns.createdAt, cutoff)));
  } catch (error) {
    console.error("Pipeline trace cleanup failed", error);
  }
}

export async function startPipelineRun(input: StartPipelineRunInput): Promise<PipelineTraceRun | null> {
  await cleanupOldTraceRuns(input.organizationId);

  try {
    const startedAt = new Date();
    const [run] = await requireDb()
      .insert(pipelineRuns)
      .values({
        organizationId: input.organizationId,
        leadId: input.leadId,
        trigger: input.trigger,
        startedAt,
        inputSummary: truncateSummary(input.inputSummary),
      })
      .returning({
        id: pipelineRuns.id,
        organizationId: pipelineRuns.organizationId,
        leadId: pipelineRuns.leadId,
        startedAt: pipelineRuns.startedAt,
      });

    return run ?? null;
  } catch (error) {
    console.error("Pipeline trace run start failed", error);

    return null;
  }
}

export async function loadPipelineRun(input: {
  id: string | null;
  organizationId: string;
  leadId?: string | null;
}): Promise<PipelineTraceRun | null> {
  if (!input.id) {
    return null;
  }

  try {
    const conditions = [eq(pipelineRuns.id, input.id), eq(pipelineRuns.organizationId, input.organizationId)];

    if (input.leadId) {
      conditions.push(eq(pipelineRuns.leadId, input.leadId));
    }

    const [run] = await requireDb()
      .select({
        id: pipelineRuns.id,
        organizationId: pipelineRuns.organizationId,
        leadId: pipelineRuns.leadId,
        startedAt: pipelineRuns.startedAt,
      })
      .from(pipelineRuns)
      .where(and(...conditions))
      .limit(1);

    return run ?? null;
  } catch (error) {
    console.error("Pipeline trace run load failed", error);

    return null;
  }
}

export async function finishPipelineRun(run: PipelineTraceRun | null, input: FinishPipelineRunInput) {
  if (!run) {
    return;
  }

  try {
    const completedAt = new Date();

    await requireDb()
      .update(pipelineRuns)
      .set({
        status: input.status,
        completedAt,
        durationMs: Math.max(0, completedAt.getTime() - run.startedAt.getTime()),
        outputSummary: truncateSummary(input.outputSummary),
        errorSummary: truncateSummary(input.errorSummary),
      })
      .where(eq(pipelineRuns.id, run.id));
  } catch (error) {
    console.error("Pipeline trace run finish failed", error);
  }
}

export async function updatePipelineRunStart(
  run: PipelineTraceRun | null,
  startedAt: Date,
  inputSummary?: string,
) {
  if (!run) {
    return;
  }

  try {
    await requireDb()
      .update(pipelineRuns)
      .set({
        startedAt,
        ...(inputSummary ? { inputSummary: truncateSummary(inputSummary) } : {}),
      })
      .where(eq(pipelineRuns.id, run.id));

    run.startedAt = startedAt;
  } catch (error) {
    console.error("Pipeline trace run start update failed", error);
  }
}

export async function recordSkippedStep(
  run: PipelineTraceRun | null,
  stepName: string,
  options: TraceStepOptions = {},
) {
  if (!run) {
    return;
  }

  try {
    const now = new Date();

    await requireDb().insert(pipelineSteps).values({
      runId: run.id,
      organizationId: run.organizationId,
      leadId: run.leadId,
      stepName,
      status: "skipped",
      startedAt: now,
      completedAt: now,
      durationMs: 0,
      model: options.model,
      metadata: sanitizeMetadata(options.metadata),
    });
  } catch (error) {
    console.error("Pipeline trace skipped step failed", error);
  }
}

export async function recordCompletedStep(
  run: PipelineTraceRun | null,
  stepName: string,
  options: RecordCompletedStepOptions = {},
) {
  if (!run) {
    return;
  }

  try {
    const completedAt = options.completedAt ?? new Date();
    const startedAt = options.startedAt ?? completedAt;

    await requireDb().insert(pipelineSteps).values({
      runId: run.id,
      organizationId: run.organizationId,
      leadId: run.leadId,
      stepName,
      status: "success",
      startedAt,
      completedAt,
      durationMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
      model: options.model,
      metadata: sanitizeMetadata(options.metadata),
    });
  } catch (error) {
    console.error("Pipeline trace completed step failed", error);
  }
}

export async function recordRunningStep(
  run: PipelineTraceRun | null,
  stepName: string,
  options: TraceStepOptions & { startedAt?: Date } = {},
) {
  if (!run) {
    return;
  }

  try {
    await requireDb().insert(pipelineSteps).values({
      runId: run.id,
      organizationId: run.organizationId,
      leadId: run.leadId,
      stepName,
      status: "running",
      startedAt: options.startedAt ?? new Date(),
      model: options.model,
      metadata: sanitizeMetadata(options.metadata),
    });
  } catch (error) {
    console.error("Pipeline trace running step failed", error);
  }
}

export async function finishLatestRunningStep(
  run: PipelineTraceRun | null,
  stepName: string,
  options: TraceStepOptions & { completedAt?: Date } = {},
): Promise<boolean> {
  if (!run) {
    return false;
  }

  try {
    const [step] = await requireDb()
      .select({
        id: pipelineSteps.id,
        startedAt: pipelineSteps.startedAt,
      })
      .from(pipelineSteps)
      .where(and(eq(pipelineSteps.runId, run.id), eq(pipelineSteps.stepName, stepName), eq(pipelineSteps.status, "running")))
      .orderBy(desc(pipelineSteps.startedAt))
      .limit(1);

    if (!step) {
      return false;
    }

    const completedAt = options.completedAt ?? new Date();

    await requireDb()
      .update(pipelineSteps)
      .set({
        status: "success",
        completedAt,
        durationMs: Math.max(0, completedAt.getTime() - step.startedAt.getTime()),
        ...(options.model ? { model: options.model } : {}),
        ...(options.metadata ? { metadata: sanitizeMetadata(options.metadata) } : {}),
      })
      .where(eq(pipelineSteps.id, step.id));

    return true;
  } catch (error) {
    console.error("Pipeline trace running step finish failed", error);

    return false;
  }
}

export async function traceStep<T>(
  run: PipelineTraceRun | null,
  stepName: string,
  options: TraceStepOptions,
  operation: () => Promise<T>,
): Promise<T> {
  if (!run) {
    return operation();
  }

  const startedAt = new Date();
  let stepId: string | null = null;

  try {
    const [step] = await requireDb()
      .insert(pipelineSteps)
      .values({
        runId: run.id,
        organizationId: run.organizationId,
        leadId: run.leadId,
        stepName,
        startedAt,
        model: options.model,
        metadata: sanitizeMetadata(options.metadata),
      })
      .returning({ id: pipelineSteps.id });

    stepId = step?.id ?? null;
  } catch (error) {
    console.error("Pipeline trace step start failed", error);
  }

  try {
    const result = await operation();
    const completedAt = new Date();

    if (stepId) {
      try {
        await requireDb()
          .update(pipelineSteps)
          .set({
            status: "success",
            completedAt,
            durationMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
          })
          .where(eq(pipelineSteps.id, stepId));
      } catch (traceError) {
        console.error("Pipeline trace step success update failed", traceError);
      }
    }

    return result;
  } catch (error) {
    const completedAt = new Date();

    if (stepId) {
      try {
        await requireDb()
          .update(pipelineSteps)
          .set({
            status: "failed",
            completedAt,
            durationMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
            errorSummary: summarizeError(error),
          })
          .where(eq(pipelineSteps.id, stepId));
      } catch (traceError) {
        console.error("Pipeline trace step failure update failed", traceError);
      }
    }

    throw error;
  }
}
