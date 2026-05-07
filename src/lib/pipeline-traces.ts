import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";
import { requireDb } from "@/db/require-db";
import { leads, pipelineRuns, pipelineSteps } from "@/db/schema";

const MAX_TRACE_RUNS = 100;

export type PipelineTraceStepView = {
  id: string;
  stepName: string;
  status: typeof pipelineSteps.$inferSelect.status;
  durationMs: number | null;
  model: string | null;
  metadata: Record<string, unknown>;
  errorSummary: string | null;
  startedAt: string;
};

export type PipelineTraceRunView = {
  id: string;
  leadId: string | null;
  leadName: string;
  trigger: string;
  status: typeof pipelineRuns.$inferSelect.status;
  durationMs: number | null;
  inputSummary: string | null;
  outputSummary: string | null;
  errorSummary: string | null;
  startedAt: string;
  completedAt: string | null;
  steps: PipelineTraceStepView[];
};

function leadLabel(input: {
  name?: string | null;
  leadName?: string | null;
  displayName?: string | null;
  platform: "telegram" | "whatsapp" | null;
  externalContactId: string | null;
  telegramUserId: string | null;
}) {
  const platform = input.platform === "whatsapp" ? "WhatsApp" : "Telegram";
  const contactId = input.externalContactId ?? input.telegramUserId;

  return input.name?.trim() || input.leadName?.trim() || input.displayName?.trim() || (contactId ? `${platform} contact ${contactId}` : "Unknown lead");
}

export async function listPipelineTracesForOrganization(
  organizationId: string,
): Promise<PipelineTraceRunView[]> {
  const db = requireDb();
  const runRows = await db
    .select({
      id: pipelineRuns.id,
      leadId: pipelineRuns.leadId,
      trigger: pipelineRuns.trigger,
      status: pipelineRuns.status,
      durationMs: pipelineRuns.durationMs,
      inputSummary: pipelineRuns.inputSummary,
      outputSummary: pipelineRuns.outputSummary,
      errorSummary: pipelineRuns.errorSummary,
      startedAt: pipelineRuns.startedAt,
      completedAt: pipelineRuns.completedAt,
      leadName: leads.name,
      displayName: leads.displayName,
      platform: leads.platform,
      externalContactId: leads.externalContactId,
      telegramUserId: leads.telegramUserId,
    })
    .from(pipelineRuns)
    .leftJoin(leads, eq(pipelineRuns.leadId, leads.id))
    .where(eq(pipelineRuns.organizationId, organizationId))
    .orderBy(desc(pipelineRuns.createdAt))
    .limit(MAX_TRACE_RUNS);

  if (runRows.length === 0) {
    return [];
  }

  const runIds = runRows.map((run) => run.id);
  const stepRows = await db
    .select({
      id: pipelineSteps.id,
      runId: pipelineSteps.runId,
      stepName: pipelineSteps.stepName,
      status: pipelineSteps.status,
      durationMs: pipelineSteps.durationMs,
      model: pipelineSteps.model,
      metadata: pipelineSteps.metadata,
      errorSummary: pipelineSteps.errorSummary,
      startedAt: pipelineSteps.startedAt,
    })
    .from(pipelineSteps)
    .where(inArray(pipelineSteps.runId, runIds))
    .orderBy(pipelineSteps.startedAt);

  const stepsByRun = buildStepsByRun(stepRows);

  return runRows.map((run) => ({
    id: run.id,
    leadId: run.leadId,
    leadName: leadLabel(run),
    trigger: run.trigger,
    status: run.status,
    durationMs: run.durationMs,
    inputSummary: run.inputSummary,
    outputSummary: run.outputSummary,
    errorSummary: run.errorSummary,
    startedAt: run.startedAt.toISOString(),
    completedAt: run.completedAt?.toISOString() ?? null,
    steps: stepsByRun.get(run.id) ?? [],
  }));
}

function buildStepsByRun(stepRows: Array<{
  id: string;
  runId: string;
  stepName: string;
  status: typeof pipelineSteps.$inferSelect.status;
  durationMs: number | null;
  model: string | null;
  metadata: Record<string, unknown>;
  errorSummary: string | null;
  startedAt: Date;
}>) {
  const stepsByRun = new Map<string, PipelineTraceStepView[]>();

  for (const step of stepRows) {
    const steps = stepsByRun.get(step.runId) ?? [];

    steps.push({
      id: step.id,
      stepName: step.stepName,
      status: step.status,
      durationMs: step.durationMs,
      model: step.model,
      metadata: step.metadata,
      errorSummary: step.errorSummary,
      startedAt: step.startedAt.toISOString(),
    });
    stepsByRun.set(step.runId, steps);
  }

  return stepsByRun;
}

export async function getPipelineTraceRunForOrganization(
  organizationId: string,
  runId: string,
): Promise<PipelineTraceRunView | null> {
  const db = requireDb();
  const [runRow] = await db
    .select({
      id: pipelineRuns.id,
      leadId: pipelineRuns.leadId,
      trigger: pipelineRuns.trigger,
      status: pipelineRuns.status,
      durationMs: pipelineRuns.durationMs,
      inputSummary: pipelineRuns.inputSummary,
      outputSummary: pipelineRuns.outputSummary,
      errorSummary: pipelineRuns.errorSummary,
      startedAt: pipelineRuns.startedAt,
      completedAt: pipelineRuns.completedAt,
      leadName: leads.name,
      displayName: leads.displayName,
      platform: leads.platform,
      externalContactId: leads.externalContactId,
      telegramUserId: leads.telegramUserId,
    })
    .from(pipelineRuns)
    .leftJoin(leads, eq(pipelineRuns.leadId, leads.id))
    .where(and(eq(pipelineRuns.organizationId, organizationId), eq(pipelineRuns.id, runId)))
    .limit(1);

  if (!runRow) {
    return null;
  }

  const stepRows = await db
    .select({
      id: pipelineSteps.id,
      runId: pipelineSteps.runId,
      stepName: pipelineSteps.stepName,
      status: pipelineSteps.status,
      durationMs: pipelineSteps.durationMs,
      model: pipelineSteps.model,
      metadata: pipelineSteps.metadata,
      errorSummary: pipelineSteps.errorSummary,
      startedAt: pipelineSteps.startedAt,
    })
    .from(pipelineSteps)
    .where(eq(pipelineSteps.runId, runId))
    .orderBy(pipelineSteps.startedAt);

  return {
    id: runRow.id,
    leadId: runRow.leadId,
    leadName: leadLabel(runRow),
    trigger: runRow.trigger,
    status: runRow.status,
    durationMs: runRow.durationMs,
    inputSummary: runRow.inputSummary,
    outputSummary: runRow.outputSummary,
    errorSummary: runRow.errorSummary,
    startedAt: runRow.startedAt.toISOString(),
    completedAt: runRow.completedAt?.toISOString() ?? null,
    steps: buildStepsByRun(stepRows).get(runId) ?? [],
  };
}
