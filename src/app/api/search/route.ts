import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireDb } from "@/db/require-db";
import { knowledgeVault, leads, messages, pipelineRuns, pipelineSteps } from "@/db/schema";
import { requireCurrentOrganization } from "@/lib/current-company";
import { knowledgeTypeLabel } from "@/lib/knowledge-vault";
import { qualificationStatusLabel } from "@/lib/qualification";

const RESULT_LIMIT = 5;
const RECORD_SEARCH_MIN_LENGTH = 2;

type SearchResult = {
  id: string;
  type: "page" | "lead" | "conversation" | "knowledge" | "trace";
  group: "Pages" | "Leads" | "Conversations" | "Knowledge Sources" | "Pipeline Traces";
  title: string;
  subtitle: string;
  href: string;
  keywords: string[];
  status?: string;
};

const pageResults: SearchResult[] = [
  {
    id: "page-dashboard",
    type: "page",
    group: "Pages",
    title: "Dashboard",
    subtitle: "Operational analytics and health signals",
    href: "/dashboard",
    keywords: ["analytics", "metrics", "health", "overview"],
  },
  {
    id: "page-leads",
    type: "page",
    group: "Pages",
    title: "Leads",
    subtitle: "CRM pipeline and AI qualification",
    href: "/leads",
    keywords: ["pipeline", "contacts", "qualification", "intent"],
  },
  {
    id: "page-inbox",
    type: "page",
    group: "Pages",
    title: "Live Inbox",
    subtitle: "Messaging conversations and lead context",
    href: "/inbox",
    keywords: ["telegram", "whatsapp", "conversations", "messages", "chat"],
  },
  {
    id: "page-agent",
    type: "page",
    group: "Pages",
    title: "Agent",
    subtitle: "AI behavior settings and reply preview",
    href: "/agent",
    keywords: ["ai", "gemini", "settings", "prompt"],
  },
  {
    id: "page-vault",
    type: "page",
    group: "Pages",
    title: "Knowledge",
    subtitle: "RAG sources and document indexing",
    href: "/vault",
    keywords: ["knowledge", "rag", "documents", "sources"],
  },
  {
    id: "page-traces",
    type: "page",
    group: "Pages",
    title: "Traces",
    subtitle: "AI pipeline runs and failures",
    href: "/traces",
    keywords: ["pipeline", "observability", "runs", "errors"],
  },
];

function compactText(value: string | null | undefined) {
  return value?.trim().replace(/\s+/g, " ") ?? "";
}

function platformLabel(platform: "telegram" | "whatsapp" | null | undefined) {
  return platform === "whatsapp" ? "WhatsApp" : "Telegram";
}

function leadName(input: {
  name?: string | null;
  leadName?: string | null;
  displayName?: string | null;
  platform?: "telegram" | "whatsapp" | null;
  externalContactId?: string | null;
  telegramUserId?: string | null;
}) {
  const contactId = input.externalContactId ?? input.telegramUserId;

  return compactText(input.name) || compactText(input.leadName) || compactText(input.displayName) || (contactId ? `${platformLabel(input.platform)} contact ${contactId}` : "Unknown lead");
}

function pageMatchesQuery(result: SearchResult, query: string) {
  if (!query) {
    return true;
  }

  const haystack = [result.title, result.subtitle, ...result.keywords].join(" ").toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function uniqueById(results: SearchResult[]) {
  const seen = new Set<string>();
  return results.filter((result) => {
    if (seen.has(result.id)) {
      return false;
    }

    seen.add(result.id);
    return true;
  });
}

export async function GET(request: Request) {
  const { organization } = await requireCurrentOrganization();
  const db = requireDb();
  const query = compactText(new URL(request.url).searchParams.get("q")).slice(0, 80);
  const pattern = `%${query}%`;
  const results: SearchResult[] = pageResults.filter((result) => pageMatchesQuery(result, query));

  if (query.length < RECORD_SEARCH_MIN_LENGTH) {
    return NextResponse.json({ results });
  }

  const leadRows = await db
    .select({
      id: leads.id,
      name: leads.name,
      displayName: leads.displayName,
      phone: leads.phone,
      platform: leads.platform,
      externalContactId: leads.externalContactId,
      telegramUserId: leads.telegramUserId,
      qualificationStatus: leads.qualificationStatus,
      intentScore: leads.intentScore,
      updatedAt: leads.updatedAt,
    })
    .from(leads)
    .where(
      and(
        eq(leads.organizationId, organization.id),
        or(
          ilike(leads.name, pattern),
          ilike(leads.displayName, pattern),
          ilike(leads.phone, pattern),
          ilike(leads.externalContactId, pattern),
          ilike(leads.telegramUserId, pattern),
          sql`${leads.qualificationStatus}::text ilike ${pattern}`,
        ),
      ),
    )
    .orderBy(desc(leads.updatedAt))
    .limit(RESULT_LIMIT);

  results.push(
    ...leadRows.map((lead): SearchResult => {
      const status = qualificationStatusLabel(lead.qualificationStatus);

      return {
        id: `lead-${lead.id}`,
        type: "lead",
        group: "Leads",
        title: leadName(lead),
        subtitle: `${status} · ${lead.intentScore}/100 · ${compactText(lead.phone) || `${platformLabel(lead.platform)} ${lead.externalContactId ?? lead.telegramUserId}`}`,
        href: `/leads?lead=${encodeURIComponent(lead.id)}`,
        keywords: [lead.platform, lead.externalContactId ?? "", lead.telegramUserId, compactText(lead.phone), status],
        status,
      };
    }),
  );

  const conversationRows = await db
    .select({
      id: leads.id,
      name: leads.name,
      displayName: leads.displayName,
      phone: leads.phone,
      platform: leads.platform,
      externalContactId: leads.externalContactId,
      telegramUserId: leads.telegramUserId,
      content: messages.content,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(leads, eq(messages.leadId, leads.id))
    .where(
      and(
        eq(messages.organizationId, organization.id),
        or(
          ilike(messages.content, pattern),
          ilike(leads.name, pattern),
          ilike(leads.displayName, pattern),
          ilike(leads.phone, pattern),
          ilike(leads.externalContactId, pattern),
          ilike(leads.telegramUserId, pattern),
        ),
      ),
    )
    .orderBy(desc(messages.createdAt))
    .limit(RESULT_LIMIT * 3);

  results.push(
    ...uniqueById(
      conversationRows.map((conversation): SearchResult => ({
        id: `conversation-${conversation.id}`,
        type: "conversation",
        group: "Conversations",
        title: leadName(conversation),
        subtitle: compactText(conversation.content).slice(0, 120) || `${platformLabel(conversation.platform)} ${conversation.externalContactId ?? conversation.telegramUserId}`,
        href: `/inbox?conversation=${encodeURIComponent(conversation.id)}`,
        keywords: [conversation.platform, conversation.externalContactId ?? "", conversation.telegramUserId, compactText(conversation.phone), compactText(conversation.content)],
      })),
    ).slice(0, RESULT_LIMIT),
  );

  const knowledgeRows = await db
    .select({
      id: knowledgeVault.id,
      knowledgeType: knowledgeVault.knowledgeType,
      sourceName: knowledgeVault.sourceName,
      chunkText: knowledgeVault.chunkText,
      createdAt: knowledgeVault.createdAt,
    })
    .from(knowledgeVault)
    .where(
      and(
        eq(knowledgeVault.organizationId, organization.id),
        or(ilike(knowledgeVault.sourceName, pattern), ilike(knowledgeVault.chunkText, pattern)),
      ),
    )
    .orderBy(desc(knowledgeVault.createdAt))
    .limit(RESULT_LIMIT * 3);

  results.push(
    ...uniqueById(
      knowledgeRows.map((source): SearchResult => ({
        id: `knowledge-${source.knowledgeType}-${source.sourceName}`,
        type: "knowledge",
        group: "Knowledge Sources",
        title: source.sourceName,
        subtitle: `${knowledgeTypeLabel(source.knowledgeType)} · ${compactText(source.chunkText).slice(0, 110) || "Indexed knowledge source"}`,
        href: `/vault?type=${source.knowledgeType}&source=${encodeURIComponent(source.sourceName)}`,
        keywords: [source.sourceName, compactText(source.chunkText), source.knowledgeType],
        status: "Indexed",
      })),
    ).slice(0, RESULT_LIMIT),
  );

  const traceRows = await db
    .select({
      id: pipelineRuns.id,
      status: pipelineRuns.status,
      inputSummary: pipelineRuns.inputSummary,
      outputSummary: pipelineRuns.outputSummary,
      errorSummary: pipelineRuns.errorSummary,
      createdAt: pipelineRuns.createdAt,
      leadName: leads.name,
      displayName: leads.displayName,
      platform: leads.platform,
      externalContactId: leads.externalContactId,
      telegramUserId: leads.telegramUserId,
    })
    .from(pipelineRuns)
    .leftJoin(leads, eq(pipelineRuns.leadId, leads.id))
    .where(
      and(
        eq(pipelineRuns.organizationId, organization.id),
        or(
          sql`${pipelineRuns.status}::text ilike ${pattern}`,
          ilike(pipelineRuns.inputSummary, pattern),
          ilike(pipelineRuns.outputSummary, pattern),
          ilike(pipelineRuns.errorSummary, pattern),
          ilike(leads.name, pattern),
          ilike(leads.displayName, pattern),
          ilike(leads.externalContactId, pattern),
          ilike(leads.telegramUserId, pattern),
        ),
      ),
    )
    .orderBy(desc(pipelineRuns.createdAt))
    .limit(RESULT_LIMIT);

  const traceStepRows =
    traceRows.length < RESULT_LIMIT
      ? await db
          .select({
            runId: pipelineSteps.runId,
            stepName: pipelineSteps.stepName,
            errorSummary: pipelineSteps.errorSummary,
            status: pipelineSteps.status,
            createdAt: pipelineSteps.createdAt,
            leadName: leads.name,
            displayName: leads.displayName,
            platform: leads.platform,
            externalContactId: leads.externalContactId,
            telegramUserId: leads.telegramUserId,
          })
          .from(pipelineSteps)
          .leftJoin(leads, eq(pipelineSteps.leadId, leads.id))
          .where(
            and(
              eq(pipelineSteps.organizationId, organization.id),
              or(
                ilike(pipelineSteps.stepName, pattern),
                sql`${pipelineSteps.status}::text ilike ${pattern}`,
                ilike(pipelineSteps.errorSummary, pattern),
                ilike(leads.name, pattern),
                ilike(leads.displayName, pattern),
                ilike(leads.externalContactId, pattern),
                ilike(leads.telegramUserId, pattern),
              ),
            ),
          )
          .orderBy(desc(pipelineSteps.createdAt))
          .limit(RESULT_LIMIT)
      : [];

  results.push(
    ...uniqueById([
      ...traceRows.map((trace): SearchResult => ({
        id: `trace-${trace.id}`,
        type: "trace",
        group: "Pipeline Traces",
        title: leadName(trace),
        subtitle:
          compactText(trace.errorSummary) ||
          compactText(trace.inputSummary) ||
          compactText(trace.outputSummary) ||
          "Pipeline run",
        href: `/traces?run=${encodeURIComponent(trace.id)}`,
        keywords: [trace.status, compactText(trace.inputSummary), compactText(trace.outputSummary), compactText(trace.errorSummary)],
        status: trace.status,
      })),
      ...traceStepRows.map((step): SearchResult => ({
        id: `trace-${step.runId}`,
        type: "trace",
        group: "Pipeline Traces",
        title: leadName(step),
        subtitle: `${step.stepName} · ${compactText(step.errorSummary) || step.status}`,
        href: `/traces?run=${encodeURIComponent(step.runId)}`,
        keywords: [step.stepName, step.status, compactText(step.errorSummary)],
        status: step.status,
      })),
    ]).slice(0, RESULT_LIMIT),
  );

  return NextResponse.json({ results });
}
