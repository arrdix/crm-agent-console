import "server-only";

import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { requireDb } from "@/db/require-db";
import {
  documentTemplates,
  integrationHealthEvents,
  knowledgeVault,
  leads,
  messagingConnections,
  messages,
  organizations,
  pipelineRuns,
  pipelineSteps,
} from "@/db/schema";
import { type DocumentTemplateType } from "@/lib/document-templates";
import { normalizeQualificationSummary, type QualificationPillar } from "@/lib/qualification";

const MAX_RECENT_CONVERSIONS = 5;
const MAX_TOP_KNOWLEDGE_SOURCES = 5;
const OPERATIONAL_WINDOW_DAYS = 30;

const intentBuckets = [
  { id: "zero", label: "0", min: 0, max: 0 },
  { id: "low", label: "1-24", min: 1, max: 24 },
  { id: "medium", label: "25-49", min: 25, max: 49 },
  { id: "qualified", label: "50-74", min: 50, max: 74 },
  { id: "high", label: "75-100", min: 75, max: 100 },
] as const;

type LeadRow = typeof leads.$inferSelect;

export type DashboardPillarDistributionItem = {
  key: "budget" | "timeline";
  label: string;
  count: number;
  percentage: number;
};

export type DashboardIntentBucket = {
  id: (typeof intentBuckets)[number]["id"];
  label: string;
  min: number;
  max: number;
  count: number;
  percentage: number;
};

export type DashboardVelocityLead = {
  id: string;
  name: string;
  intentScore: number;
  conversionHours: number;
  firstSeen: string;
  convertedAt: string;
};

export type DashboardTopKnowledgeSource = {
  sourceName: string;
  retrievals: number;
  percentage: number;
};

export type DashboardSpamValueRatio = {
  dropped: number;
  proceeded: number;
  total: number;
  droppedPercentage: number;
  proceededPercentage: number;
};

export type DashboardTraceHealth = {
  success: number;
  failed: number;
  dropped: number;
  total: number;
  successPercentage: number;
  failedPercentage: number;
  droppedPercentage: number;
};

export type DashboardResponseLatency = {
  averageMs: number | null;
  medianMs: number | null;
  p95Ms: number | null;
  sampleCount: number;
  recentPoints: number[];
};

export type DashboardDocumentGenerationVolume = {
  delivered: number;
};

export type DashboardMessageVolumePoint = {
  label: string;
  count: number;
};

export type DashboardMessageVolumeTrends = {
  daily: DashboardMessageVolumePoint[];
  hourly: DashboardMessageVolumePoint[];
  total: number;
  peakHour: string | null;
};

export type DashboardStepFailureItem = {
  stepName: string;
  label: string;
  attempts: number;
  successes: number;
  failures: number;
  failurePercentage: number;
  latestFailureSummary: string | null;
  latestFailureAt: string | null;
};

export type DashboardApiHealthService = {
  status: "healthy" | "degraded" | "down" | "unknown";
  label: string;
  lastSeenAt: string | null;
  successCount: number;
  failureCount: number;
  total: number;
  latestErrorSummary: string | null;
};

export type DashboardApiHealth = {
  gemini: DashboardApiHealthService;
  telegramWebhook: DashboardApiHealthService;
};

export type DashboardSetupChecklistItem = {
  id: "company_profile" | "messaging_connection" | "agent_online" | "knowledge_vault" | "document_templates";
  label: string;
  isComplete: boolean;
  statusLabel: string;
  howToCheck: string;
  href: string;
  ctaLabel: string;
};

export type DashboardSetupStatus = {
  completedCount: number;
  totalCount: number;
  items: DashboardSetupChecklistItem[];
};

export type DashboardAnalytics = {
  hasCompletedOnboarding: boolean;
  totalLeads: number;
  pillarDistribution: DashboardPillarDistributionItem[];
  intentHeatmap: DashboardIntentBucket[];
  conversionVelocity: {
    convertedLeadCount: number;
    averageHours: number | null;
    medianHours: number | null;
    recentLeads: DashboardVelocityLead[];
  };
  topKnowledgeSources: DashboardTopKnowledgeSource[];
  spamValueRatio: DashboardSpamValueRatio;
  traceHealth: DashboardTraceHealth;
  responseLatency: DashboardResponseLatency;
  documentGenerationVolume: DashboardDocumentGenerationVolume;
  messageVolumeTrends: DashboardMessageVolumeTrends;
  stepFailureAnalysis: DashboardStepFailureItem[];
  apiHealth: DashboardApiHealth;
  setupStatus: DashboardSetupStatus;
};

type LeadExtractionStepRow = {
  runId: string;
};

type OperationalMessageRow = {
  leadId: string;
  sender: typeof messages.$inferSelect.sender;
  metadata: Record<string, unknown>;
  createdAt: Date;
};

type OperationalStepRow = {
  stepName: string;
  status: typeof pipelineSteps.$inferSelect.status;
  model: string | null;
  errorSummary: string | null;
  createdAt: Date;
};

type LatestIntegrationHealthEventRow = {
  status: typeof integrationHealthEvents.$inferSelect.status;
  errorSummary: string | null;
  checkedAt: Date;
};

type KnowledgePresenceRow = {
  sourceCount: number;
  chunkCount: number;
};

function percent(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

function operationalWindowStart() {
  return new Date(Date.now() - OPERATIONAL_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

function extractRetrievedKnowledgeIds(metadata: Record<string, unknown>) {
  const rawIds = metadata.retrievedKnowledgeIds;

  if (!Array.isArray(rawIds)) {
    return [];
  }

  return rawIds.filter((id): id is string => typeof id === "string");
}

function leadDisplayName(lead: Pick<LeadRow, "name" | "displayName" | "platform" | "externalContactId" | "telegramUserId">) {
  const platform = lead.platform === "whatsapp" ? "WhatsApp" : "Telegram";

  return lead.name?.trim() || lead.displayName?.trim() || `${platform} contact ${lead.externalContactId ?? lead.telegramUserId}`;
}

function getBucketForScore(score: number) {
  const normalizedScore = Math.max(0, Math.min(100, score));

  return intentBuckets.find((bucket) => normalizedScore >= bucket.min && normalizedScore <= bucket.max) ?? intentBuckets[0];
}

function pillarUpdatedAt(lead: LeadRow, pillar: QualificationPillar) {
  const value = normalizeQualificationSummary(lead.qualificationSummary)[pillar].updatedAt;

  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function highIntentConversionDate(lead: LeadRow) {
  const summary = normalizeQualificationSummary(lead.qualificationSummary);
  const identifiedDates = (["intent", "budget", "timeline", "authority"] as const)
    .filter((pillar) => summary[pillar].state === "identified")
    .map((pillar) => pillarUpdatedAt(lead, pillar))
    .filter((date): date is Date => Boolean(date))
    .sort((a, b) => a.getTime() - b.getTime());

  return identifiedDates[2] ?? lead.updatedAt;
}

function hoursBetween(start: Date, end: Date) {
  return Math.max(0, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
}

function roundHours(value: number) {
  return Math.round(value * 10) / 10;
}

function median(values: number[]) {
  if (values.length === 0) {
    return null;
  }

  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) {
    return sorted[middle] ?? null;
  }

  const left = sorted[middle - 1];
  const right = sorted[middle];

  return left === undefined || right === undefined ? null : (left + right) / 2;
}

function percentile(values: number[], percentileValue: number) {
  if (values.length === 0) {
    return null;
  }

  const sorted = values.slice().sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((percentileValue / 100) * sorted.length) - 1));

  return sorted[index] ?? null;
}

function isFirstAiReply(message: OperationalMessageRow) {
  if (message.sender !== "ai") {
    return false;
  }

  if (message.metadata.action === "generate_offering_pdf") {
    return false;
  }

  const bubbleIndex = message.metadata.bubbleIndex;

  return typeof bubbleIndex !== "number" || bubbleIndex === 0;
}

function isDeliveredOfferingPdf(message: OperationalMessageRow) {
  return message.sender === "ai" && message.metadata.action === "generate_offering_pdf";
}

function formatDayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function buildDayKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function buildMessageVolumeTrends(messageRows: OperationalMessageRow[]): DashboardMessageVolumeTrends {
  const userMessages = messageRows.filter((message) => message.sender === "user");
  const dailyCounts = new Map<string, number>();
  const dailyLabels = new Map<string, string>();
  const today = startOfLocalDay(new Date());

  for (let dayOffset = OPERATIONAL_WINDOW_DAYS - 1; dayOffset >= 0; dayOffset -= 1) {
    const date = new Date(today);

    date.setDate(today.getDate() - dayOffset);

    const key = buildDayKey(date);
    dailyCounts.set(key, 0);
    dailyLabels.set(key, formatDayLabel(date));
  }

  const hourlyCounts = Array.from({ length: 24 }, () => 0);

  for (const message of userMessages) {
    const dayKey = buildDayKey(message.createdAt);

    if (dailyCounts.has(dayKey)) {
      dailyCounts.set(dayKey, (dailyCounts.get(dayKey) ?? 0) + 1);
    }

    hourlyCounts[message.createdAt.getHours()] += 1;
  }

  const daily = Array.from(dailyCounts.entries()).map(([key, count]) => ({
    label: dailyLabels.get(key) ?? key,
    count,
  }));
  const hourly = hourlyCounts.map((count, hour) => ({
    label: `${hour.toString().padStart(2, "0")}:00`,
    count,
  }));
  const maxHourlyCount = Math.max(...hourlyCounts);
  const peakHourIndex = maxHourlyCount > 0 ? hourlyCounts.findIndex((count) => count === maxHourlyCount) : -1;

  return {
    daily,
    hourly,
    total: userMessages.length,
    peakHour: peakHourIndex >= 0 ? `${peakHourIndex.toString().padStart(2, "0")}:00` : null,
  };
}

function buildResponseLatency(messageRows: OperationalMessageRow[]): DashboardResponseLatency {
  const pendingUserMessageByLead = new Map<string, Date>();
  const latencySamples: Array<{ createdAt: Date; latencyMs: number }> = [];

  for (const message of messageRows) {
    if (message.sender === "user") {
      pendingUserMessageByLead.set(message.leadId, message.createdAt);
      continue;
    }

    if (!isFirstAiReply(message)) {
      continue;
    }

    const userMessageAt = pendingUserMessageByLead.get(message.leadId);

    if (!userMessageAt) {
      continue;
    }

    latencySamples.push({
      createdAt: message.createdAt,
      latencyMs: Math.max(0, message.createdAt.getTime() - userMessageAt.getTime()),
    });
    pendingUserMessageByLead.delete(message.leadId);
  }

  const latencies = latencySamples.map((sample) => sample.latencyMs);
  const averageMs = latencies.length > 0 ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null;

  return {
    averageMs,
    medianMs: median(latencies),
    p95Ms: percentile(latencies, 95),
    sampleCount: latencies.length,
    recentPoints: latencySamples
      .slice()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 12)
      .reverse()
      .map((sample) => sample.latencyMs),
  };
}

const stepFailureLabels: Record<string, string> = {
  spam_check: "Spam Check",
  lead_extraction: "Lead Extraction",
  knowledge_retrieval: "Knowledge Retrieval",
  reply_generation: "Reply Generation",
  message_send: "Message Sending",
  telegram_send: "Telegram Sending",
  offer_pdf_generation: "PDF Generation",
};

const prioritizedStepNames = [
  "knowledge_retrieval",
  "message_send",
  "telegram_send",
  "offer_pdf_generation",
  "reply_generation",
  "lead_extraction",
  "spam_check",
] as const;

function stepLabel(stepName: string) {
  return stepFailureLabels[stepName] ?? stepName.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function buildStepFailureAnalysis(stepRows: OperationalStepRow[]): DashboardStepFailureItem[] {
  const stepNames = new Set<string>(prioritizedStepNames);

  for (const step of stepRows) {
    stepNames.add(step.stepName);
  }

  return Array.from(stepNames)
    .map((stepName) => {
      const rows = stepRows.filter((step) => step.stepName === stepName);
      const failures = rows.filter((step) => step.status === "failed");
      const successes = rows.filter((step) => step.status === "success").length;
      const latestFailure = failures.slice().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null;

      return {
        stepName,
        label: stepLabel(stepName),
        attempts: rows.length,
        successes,
        failures: failures.length,
        failurePercentage: percent(failures.length, rows.length),
        latestFailureSummary: latestFailure?.errorSummary ?? null,
        latestFailureAt: latestFailure?.createdAt.toISOString() ?? null,
      };
    })
    .filter((item) => item.attempts > 0 || prioritizedStepNames.includes(item.stepName as (typeof prioritizedStepNames)[number]))
    .sort((a, b) => {
      const aPriority = prioritizedStepNames.indexOf(a.stepName as (typeof prioritizedStepNames)[number]);
      const bPriority = prioritizedStepNames.indexOf(b.stepName as (typeof prioritizedStepNames)[number]);

      if (aPriority !== -1 || bPriority !== -1) {
        return (aPriority === -1 ? Number.MAX_SAFE_INTEGER : aPriority) - (bPriority === -1 ? Number.MAX_SAFE_INTEGER : bPriority);
      }

      return b.failures - a.failures || a.label.localeCompare(b.label);
    });
}

function buildGeminiHealth(stepRows: OperationalStepRow[]): DashboardApiHealthService {
  const geminiRows = stepRows.filter((step) => step.model?.toLowerCase().startsWith("gemini"));
  const failures = geminiRows.filter((step) => step.status === "failed");
  const successes = geminiRows.filter((step) => step.status === "success").length;
  const latestSeen = geminiRows.slice().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null;
  const latestFailure = failures.slice().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null;
  let status: DashboardApiHealthService["status"] = "unknown";

  if (geminiRows.length > 0) {
    if (successes === 0 && failures.length > 0) {
      status = "down";
    } else if (failures.length > 0) {
      status = "degraded";
    } else {
      status = "healthy";
    }
  }

  return {
    status,
    label: status === "unknown" ? "No Data" : status === "down" ? "Down" : status === "degraded" ? "Degraded" : "Healthy",
    lastSeenAt: latestSeen?.createdAt.toISOString() ?? null,
    successCount: successes,
    failureCount: failures.length,
    total: geminiRows.length,
    latestErrorSummary: latestFailure?.errorSummary ?? null,
  };
}

function buildTelegramWebhookHealth(event: LatestIntegrationHealthEventRow | null): DashboardApiHealthService {
  if (!event) {
    return {
      status: "unknown",
      label: "Unknown",
      lastSeenAt: null,
      successCount: 0,
      failureCount: 0,
      total: 0,
      latestErrorSummary: null,
    };
  }

  const healthy = event.status === "success";

  return {
    status: healthy ? "healthy" : "down",
    label: healthy ? "Registered" : "Failed",
    lastSeenAt: event.checkedAt.toISOString(),
    successCount: healthy ? 1 : 0,
    failureCount: healthy ? 0 : 1,
    total: 1,
    latestErrorSummary: event.errorSummary,
  };
}

function hasText(value: string | null | undefined) {
  return Boolean(value?.trim());
}

export function isOrganizationProfileComplete(organization: Pick<
  typeof organizations.$inferSelect,
  "name" | "defaultLanguage" | "brandVoice" | "replyInstructions" | "conversationRules"
>) {
  return (
    hasText(organization.name) &&
    hasText(organization.defaultLanguage) &&
    hasText(organization.brandVoice) &&
    hasText(organization.replyInstructions) &&
    hasText(organization.conversationRules)
  );
}

export function canEnableAgentOnline(input: {
  profileComplete: boolean;
  hasMessagingConnection: boolean;
  knowledgeSourceCount: number;
  hasTemplate: boolean;
}) {
  return (
    input.profileComplete &&
    input.hasMessagingConnection &&
    input.knowledgeSourceCount > 0 &&
    input.hasTemplate
  );
}

function messagingPlatformLabel(platform: typeof messagingConnections.$inferSelect.platform) {
  return platform === "whatsapp" ? "WhatsApp" : "Telegram";
}

function connectedMessagingLabel(platforms: Array<typeof messagingConnections.$inferSelect.platform>) {
  const uniqueLabels = Array.from(new Set(platforms.map(messagingPlatformLabel)));

  if (uniqueLabels.length === 0) {
    return null;
  }

  if (uniqueLabels.length === 1) {
    return `${uniqueLabels[0]} is connected.`;
  }

  return `${uniqueLabels.slice(0, -1).join(", ")} and ${uniqueLabels.at(-1)} are connected.`;
}

function buildSetupStatus(input: {
  organization: typeof organizations.$inferSelect;
  apiHealth: DashboardApiHealth;
  connectedMessagingPlatforms: Array<typeof messagingConnections.$inferSelect.platform>;
  knowledgeSourceCount: number;
  knowledgeChunkCount: number;
  defaultTemplateTypes: Set<DocumentTemplateType>;
  totalTemplateCount: number;
}): DashboardSetupStatus {
  const hasAnyTemplate = input.totalTemplateCount > 0;
  const messagingConnectionLabel = connectedMessagingLabel(input.connectedMessagingPlatforms);
  const profileComplete = isOrganizationProfileComplete(input.organization);
  const canGoOnline = canEnableAgentOnline({
    profileComplete,
    hasMessagingConnection: input.connectedMessagingPlatforms.length > 0,
    knowledgeSourceCount: input.knowledgeSourceCount,
    hasTemplate: hasAnyTemplate,
  });
  const items: DashboardSetupChecklistItem[] = [
    {
      id: "company_profile",
      label: "Company profile",
      isComplete: profileComplete,
      statusLabel: profileComplete ? "Complete" : "Incomplete",
      howToCheck: profileComplete
        ? "Company identity, language, and reply behavior are present."
        : "Review company identity, language, and reply behavior.",
      href: "/agent",
      ctaLabel: "Review agent",
    },
    {
      id: "messaging_connection",
      label: "Messaging connection",
      isComplete: input.connectedMessagingPlatforms.length > 0,
      statusLabel: input.connectedMessagingPlatforms.length > 0 ? "Complete" : "Incomplete",
      howToCheck: messagingConnectionLabel ?? "Connect Telegram or WhatsApp before continuing.",
      href: "/integrations",
      ctaLabel: "Open integrations",
    },
    {
      id: "knowledge_vault",
      label: "Knowledge vault",
      isComplete: input.knowledgeSourceCount > 0,
      statusLabel: input.knowledgeSourceCount > 0 ? "Complete" : "Incomplete",
      howToCheck:
        input.knowledgeSourceCount > 0
          ? `${input.knowledgeChunkCount} indexed chunk${input.knowledgeChunkCount === 1 ? "" : "s"} are available for retrieval.`
          : "Add at least one company, product, or promo source to the vault.",
      href: "/vault",
      ctaLabel: "Open vault",
    },
    {
      id: "document_templates",
      label: "Document templates",
      isComplete: hasAnyTemplate,
      statusLabel: hasAnyTemplate ? "Complete" : "Incomplete",
      howToCheck: hasAnyTemplate
        ? `${input.totalTemplateCount} template${input.totalTemplateCount === 1 ? "" : "s"} available.`
        : "Create or duplicate a document template.",
      href: "/templates",
      ctaLabel: "Open templates",
    },
    {
      id: "agent_online",
      label: "Agent online",
      isComplete: input.organization.isAgentOnline,
      statusLabel: input.organization.isAgentOnline ? "Complete" : "Incomplete",
      howToCheck: input.organization.isAgentOnline
        ? "The dashboard shell shows the agent as online."
        : canGoOnline
          ? "Use the status toggle in the dashboard header to bring the agent online."
          : "Complete the four onboarding checks above before turning the agent on.",
      href: "/dashboard#agent-online-toggle",
      ctaLabel: "Open toggle",
    },
  ];

  return {
    completedCount: items.filter((item) => item.isComplete).length,
    totalCount: items.length,
    items,
  };
}

function isSetupStatusComplete(setupStatus: DashboardSetupStatus) {
  return setupStatus.totalCount > 0 && setupStatus.completedCount === setupStatus.totalCount;
}

function isMissingRelationError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  if ("code" in error && error.code === "42P01") {
    return true;
  }

  if ("cause" in error) {
    return isMissingRelationError(error.cause);
  }

  return false;
}

export async function getLatestTelegramWebhookHealthEvent(organizationId: string): Promise<LatestIntegrationHealthEventRow | null> {
  try {
    return (
      (await requireDb()
        .select({
          status: integrationHealthEvents.status,
          errorSummary: integrationHealthEvents.errorSummary,
          checkedAt: integrationHealthEvents.checkedAt,
        })
        .from(integrationHealthEvents)
        .where(
          and(
            eq(integrationHealthEvents.organizationId, organizationId),
            eq(integrationHealthEvents.service, "telegram_webhook"),
            eq(integrationHealthEvents.operation, "setWebhook"),
          ),
        )
        .orderBy(desc(integrationHealthEvents.checkedAt))
        .limit(1))[0] ?? null
    );
  } catch (error) {
    if (isMissingRelationError(error)) {
      console.warn("Integration health events table is unavailable; API health will be partial until migrations run.");

      return null;
    }

    throw error;
  }
}

export async function getDashboardAnalyticsForOrganization(organizationId: string): Promise<DashboardAnalytics> {
  const db = requireDb();
  const windowStart = operationalWindowStart();
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);

  if (!organization) {
    throw new Error("Organization not found.");
  }

  const leadRows = await db
    .select()
    .from(leads)
    .where(eq(leads.organizationId, organizationId))
    .orderBy(desc(leads.updatedAt));
  const totalLeads = leadRows.length;
  const budgetQualified = leadRows.filter((lead) => normalizeQualificationSummary(lead.qualificationSummary).budget.state === "identified").length;
  const timelineQualified = leadRows.filter((lead) => normalizeQualificationSummary(lead.qualificationSummary).timeline.state === "identified").length;
  const bucketCounts = new Map<(typeof intentBuckets)[number]["id"], number>(intentBuckets.map((bucket) => [bucket.id, 0]));

  for (const lead of leadRows) {
    const bucket = getBucketForScore(lead.intentScore);
    bucketCounts.set(bucket.id, (bucketCounts.get(bucket.id) ?? 0) + 1);
  }

  const convertedLeads = leadRows
    .filter((lead) => lead.qualificationStatus === "high_intent")
    .map((lead) => {
      const convertedAt = highIntentConversionDate(lead);

      return {
        id: lead.id,
        name: leadDisplayName(lead),
        intentScore: lead.intentScore,
        conversionHours: roundHours(hoursBetween(lead.createdAt, convertedAt)),
        firstSeen: lead.createdAt.toISOString(),
        convertedAt: convertedAt.toISOString(),
      };
    })
    .sort((a, b) => Date.parse(b.convertedAt) - Date.parse(a.convertedAt));
  const conversionHours = convertedLeads.map((lead) => lead.conversionHours);
  const averageHours =
    conversionHours.length > 0 ? roundHours(conversionHours.reduce((sum, value) => sum + value, 0) / conversionHours.length) : null;
  const medianHours = median(conversionHours);
  const operationalMessageRows = await db
    .select({
      leadId: messages.leadId,
      sender: messages.sender,
      metadata: messages.metadata,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(and(eq(messages.organizationId, organizationId), gte(messages.createdAt, windowStart)))
    .orderBy(messages.createdAt);
  const responseLatency = buildResponseLatency(operationalMessageRows);
  const messageVolumeTrends = buildMessageVolumeTrends(operationalMessageRows);
  const deliveredOfferingPdfs = operationalMessageRows.filter(isDeliveredOfferingPdf).length;
  const retrievedKnowledgeIds = operationalMessageRows
    .filter((message) => message.sender === "ai")
    .flatMap((message) => extractRetrievedKnowledgeIds(message.metadata));
  const sourceRows =
    retrievedKnowledgeIds.length > 0
      ? await db
          .select({
            id: knowledgeVault.id,
            sourceName: knowledgeVault.sourceName,
          })
          .from(knowledgeVault)
          .where(and(eq(knowledgeVault.organizationId, organizationId), inArray(knowledgeVault.id, Array.from(new Set(retrievedKnowledgeIds)))))
      : [];
  const sourceNameById = new Map(sourceRows.map((source) => [source.id, source.sourceName]));
  const sourceRetrievalCounts = new Map<string, number>();

  for (const id of retrievedKnowledgeIds) {
    const sourceName = sourceNameById.get(id);

    if (sourceName) {
      sourceRetrievalCounts.set(sourceName, (sourceRetrievalCounts.get(sourceName) ?? 0) + 1);
    }
  }

  const totalKnowledgeRetrievals = Array.from(sourceRetrievalCounts.values()).reduce((sum, count) => sum + count, 0);
  const topKnowledgeSources = Array.from(sourceRetrievalCounts.entries())
    .map(([sourceName, retrievals]) => ({
      sourceName,
      retrievals,
      percentage: percent(retrievals, totalKnowledgeRetrievals),
    }))
    .sort((a, b) => b.retrievals - a.retrievals || a.sourceName.localeCompare(b.sourceName))
    .slice(0, MAX_TOP_KNOWLEDGE_SOURCES);
  const runRows = await db
    .select({
      id: pipelineRuns.id,
      status: pipelineRuns.status,
    })
    .from(pipelineRuns)
    .where(and(eq(pipelineRuns.organizationId, organizationId), gte(pipelineRuns.startedAt, windowStart)));
  const runIds = runRows.map((run) => run.id);
  const stepRows: OperationalStepRow[] =
    runIds.length > 0
      ? await db
          .select({
            stepName: pipelineSteps.stepName,
            status: pipelineSteps.status,
            model: pipelineSteps.model,
            errorSummary: pipelineSteps.errorSummary,
            createdAt: pipelineSteps.createdAt,
          })
          .from(pipelineSteps)
          .where(and(eq(pipelineSteps.organizationId, organizationId), inArray(pipelineSteps.runId, runIds)))
      : [];
  const latestTelegramWebhookEvent = await getLatestTelegramWebhookHealthEvent(organizationId);
  const knowledgePresenceRows = await db.execute<KnowledgePresenceRow>(sql`
    select
      count(distinct ${knowledgeVault.sourceName})::int as "sourceCount",
      count(*)::int as "chunkCount"
    from ${knowledgeVault}
    where ${knowledgeVault.organizationId} = ${organizationId}
  `);
  const knowledgePresence = Array.from(knowledgePresenceRows)[0];
  const templateRows = await db
    .select({
      documentType: documentTemplates.documentType,
      isDefault: documentTemplates.isDefault,
    })
    .from(documentTemplates)
    .where(eq(documentTemplates.organizationId, organizationId));
  const connectedMessagingRows = await db
    .select({ platform: messagingConnections.platform })
    .from(messagingConnections)
    .where(
      and(
        eq(messagingConnections.organizationId, organizationId),
        eq(messagingConnections.status, "connected"),
      ),
    );
  const defaultTemplateTypes = new Set<DocumentTemplateType>(
    templateRows.filter((row) => row.isDefault).map((row) => row.documentType),
  );
  const leadExtractionRows: LeadExtractionStepRow[] =
    runIds.length > 0
      ? await db
          .selectDistinct({ runId: pipelineSteps.runId })
          .from(pipelineSteps)
          .where(
            and(
              eq(pipelineSteps.organizationId, organizationId),
              eq(pipelineSteps.stepName, "lead_extraction"),
              inArray(pipelineSteps.runId, runIds),
            ),
          )
      : [];
  const droppedRuns = runRows.filter((run) => run.status === "dropped").length;
  const proceededRuns = leadExtractionRows.length;
  const spamValueTotal = droppedRuns + proceededRuns;
  const successfulRuns = runRows.filter((run) => run.status === "success").length;
  const failedRuns = runRows.filter((run) => run.status === "failed").length;
  const traceDroppedRuns = runRows.filter((run) => run.status === "dropped").length;
  const traceHealthTotal = successfulRuns + failedRuns + traceDroppedRuns;
  const stepFailureAnalysis = buildStepFailureAnalysis(stepRows);
  const apiHealth = {
    gemini: buildGeminiHealth(stepRows),
    telegramWebhook: buildTelegramWebhookHealth(latestTelegramWebhookEvent),
  };
  const setupStatus = buildSetupStatus({
    organization,
    apiHealth,
    connectedMessagingPlatforms: connectedMessagingRows.map((row) => row.platform),
    knowledgeSourceCount: knowledgePresence?.sourceCount ?? 0,
    knowledgeChunkCount: knowledgePresence?.chunkCount ?? 0,
    defaultTemplateTypes,
    totalTemplateCount: templateRows.length,
  });
  const hasCompletedOnboarding = isSetupStatusComplete(setupStatus);

  if (organization.hasCompletedOnboarding !== hasCompletedOnboarding) {
    await db
      .update(organizations)
      .set({ hasCompletedOnboarding, updatedAt: sql`now()` })
      .where(eq(organizations.id, organization.id));
  }

  return {
    hasCompletedOnboarding,
    totalLeads,
    pillarDistribution: [
      {
        key: "budget",
        label: "Budget Qualified",
        count: budgetQualified,
        percentage: percent(budgetQualified, totalLeads),
      },
      {
        key: "timeline",
        label: "Timeline Qualified",
        count: timelineQualified,
        percentage: percent(timelineQualified, totalLeads),
      },
    ],
    intentHeatmap: intentBuckets.map((bucket) => {
      const count = bucketCounts.get(bucket.id) ?? 0;

      return {
        ...bucket,
        count,
        percentage: percent(count, totalLeads),
      };
    }),
    conversionVelocity: {
      convertedLeadCount: convertedLeads.length,
      averageHours,
      medianHours: medianHours === null ? null : roundHours(medianHours),
      recentLeads: convertedLeads.slice(0, MAX_RECENT_CONVERSIONS),
    },
    topKnowledgeSources,
    spamValueRatio: {
      dropped: droppedRuns,
      proceeded: proceededRuns,
      total: spamValueTotal,
      droppedPercentage: percent(droppedRuns, spamValueTotal),
      proceededPercentage: percent(proceededRuns, spamValueTotal),
    },
    traceHealth: {
      success: successfulRuns,
      failed: failedRuns,
      dropped: traceDroppedRuns,
      total: traceHealthTotal,
      successPercentage: percent(successfulRuns, traceHealthTotal),
      failedPercentage: percent(failedRuns, traceHealthTotal),
      droppedPercentage: percent(traceDroppedRuns, traceHealthTotal),
    },
    responseLatency,
    documentGenerationVolume: {
      delivered: deliveredOfferingPdfs,
    },
    messageVolumeTrends,
    stepFailureAnalysis,
    apiHealth,
    setupStatus,
  };
}
