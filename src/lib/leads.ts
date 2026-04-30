import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";
import { requireDb } from "@/db/require-db";
import { knowledgeVault, leads, messages } from "@/db/schema";
import type { Tone } from "@/lib/mock-data";

const MAX_LEADS = 100;
const MAX_MESSAGES_FOR_EVIDENCE = 500;

type LeadRow = typeof leads.$inferSelect;

export type LeadCustomField = {
  label: string;
  value: string;
};

export type LeadListItem = {
  id: string;
  name: string;
  company: string;
  phone: string;
  source: string;
  date: string;
  stage: string;
  tone: Tone;
  value: string;
  docs: string[];
  customFields: LeadCustomField[];
};

export type LeadMetrics = {
  activeLeads: number;
  averageIntent: number;
  qualified: number;
  needsHandoff: number;
};

export type LeadListResult = {
  metrics: LeadMetrics;
  leads: LeadListItem[];
};

type MessageEvidenceRow = {
  leadId: string;
  metadata: Record<string, unknown>;
};

function statusLabel(status: LeadRow["qualificationStatus"], score: number) {
  if (status === "handoff") {
    return "Handoff";
  }

  if (status === "qualified") {
    return "Qualified";
  }

  if (status === "disqualified") {
    return "Disqualified";
  }

  if (score >= 70) {
    return "High Intent";
  }

  if (score >= 35 || status === "qualifying") {
    return "Qualifying";
  }

  return "New";
}

function statusTone(status: LeadRow["qualificationStatus"], score: number): Tone {
  if (status === "disqualified") {
    return "error";
  }

  if (status === "qualified") {
    return "success";
  }

  if (status === "handoff") {
    return "muted";
  }

  if (score >= 70) {
    return "accent";
  }

  if (score >= 35 || status === "qualifying") {
    return "blue";
  }

  return "muted";
}

function formatLeadDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function extractRetrievedKnowledgeIds(metadata: Record<string, unknown>) {
  const rawIds = metadata.retrievedKnowledgeIds;

  if (!Array.isArray(rawIds)) {
    return [];
  }

  return rawIds.filter((id): id is string => typeof id === "string");
}

function buildDocsByLead(messageRows: MessageEvidenceRow[], sourceNameById: Map<string, string>) {
  const docsByLead = new Map<string, string[]>();

  for (const message of messageRows) {
    const docs = docsByLead.get(message.leadId) ?? [];

    for (const id of extractRetrievedKnowledgeIds(message.metadata)) {
      const sourceName = sourceNameById.get(id);

      if (sourceName && !docs.includes(sourceName)) {
        docs.push(sourceName);
      }
    }

    docsByLead.set(message.leadId, docs);
  }

  return docsByLead;
}

function buildMetrics(leadRows: LeadRow[]): LeadMetrics {
  const totalIntent = leadRows.reduce((sum, lead) => sum + lead.intentScore, 0);

  return {
    activeLeads: leadRows.length,
    averageIntent: leadRows.length > 0 ? Math.round(totalIntent / leadRows.length) : 0,
    qualified: leadRows.filter((lead) => lead.qualificationStatus === "qualified").length,
    needsHandoff: leadRows.filter((lead) => lead.qualificationStatus === "handoff").length,
  };
}

export async function listLeadsForOrganization(organizationId: string): Promise<LeadListResult> {
  const db = requireDb();
  const leadRows = await db
    .select()
    .from(leads)
    .where(eq(leads.organizationId, organizationId))
    .orderBy(desc(leads.updatedAt))
    .limit(MAX_LEADS);

  if (leadRows.length === 0) {
    return {
      metrics: buildMetrics([]),
      leads: [],
    };
  }

  const messageRows = await db
    .select({
      leadId: messages.leadId,
      metadata: messages.metadata,
    })
    .from(messages)
    .where(and(eq(messages.organizationId, organizationId), inArray(messages.leadId, leadRows.map((lead) => lead.id))))
    .orderBy(desc(messages.createdAt))
    .limit(MAX_MESSAGES_FOR_EVIDENCE);

  const knowledgeIds = Array.from(
    new Set(messageRows.flatMap((message) => extractRetrievedKnowledgeIds(message.metadata))),
  );
  const sourceRows =
    knowledgeIds.length > 0
      ? await db
          .select({
            id: knowledgeVault.id,
            sourceName: knowledgeVault.sourceName,
          })
          .from(knowledgeVault)
          .where(and(eq(knowledgeVault.organizationId, organizationId), inArray(knowledgeVault.id, knowledgeIds)))
      : [];
  const sourceNameById = new Map(sourceRows.map((source) => [source.id, source.sourceName]));
  const docsByLead = buildDocsByLead(messageRows, sourceNameById);

  return {
    metrics: buildMetrics(leadRows),
    leads: leadRows.map((lead) => ({
      id: lead.id,
      name: lead.name?.trim() || `Telegram user ${lead.telegramUserId}`,
      company: "Telegram CRM",
      phone: lead.phone?.trim() || lead.telegramUserId,
      source: "Telegram",
      date: formatLeadDate(lead.updatedAt),
      stage: statusLabel(lead.qualificationStatus, lead.intentScore),
      tone: statusTone(lead.qualificationStatus, lead.intentScore),
      value: `${lead.intentScore}%`,
      docs: docsByLead.get(lead.id) ?? [],
      customFields: [
        { label: "Intent score", value: `${lead.intentScore}/100` },
        { label: "Qualification", value: statusLabel(lead.qualificationStatus, lead.intentScore) },
        { label: "Telegram ID", value: lead.telegramUserId },
        { label: "First seen", value: formatDateTime(lead.createdAt) },
        { label: "Last updated", value: formatDateTime(lead.updatedAt) },
      ],
    })),
  };
}
