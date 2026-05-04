import { relations } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  boolean,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
  varchar,
} from "drizzle-orm/pg-core";
import {
  defaultAgentBrandVoice,
  defaultAgentConversationRules,
  defaultAgentReplyInstructions,
} from "@/lib/agent-defaults";
import type { QualificationSummary } from "@/lib/qualification";

export const messageSenderEnum = pgEnum("message_sender", ["ai", "user", "human"]);
export const qualificationStatusEnum = pgEnum("qualification_status", [
  "new",
  "cold",
  "medium_intent",
  "high_intent",
  "closing",
]);

export const pipelineRunStatusEnum = pgEnum("pipeline_run_status", ["running", "success", "failed", "dropped"]);
export const pipelineStepStatusEnum = pgEnum("pipeline_step_status", ["running", "success", "failed", "skipped"]);
export const integrationHealthStatusEnum = pgEnum("integration_health_status", ["success", "failed"]);
export const userRoleEnum = pgEnum("user_role", ["user", "superadmin"]);
export const knowledgeTypeEnum = pgEnum("knowledge_type", ["product", "company", "active_promo"]);
export const documentTemplateTypeEnum = pgEnum("document_template_type", [
  "offering_letter",
  "invoice",
  "promotional_letter",
]);
export const telegramReplyJobStatusEnum = pgEnum("telegram_reply_job_status", [
  "pending",
  "processing",
  "succeeded",
  "failed",
]);

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  role: userRoleEnum("role").notNull().default("user"),
});

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerUserId: text("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  name: varchar("name", { length: 160 }).notNull(),
  telegramBotToken: text("telegram_bot_token").notNull(),
  telegramWebhookSecret: text("telegram_webhook_secret").notNull(),
  isAgentOnline: boolean("is_agent_online").notNull().default(false),
  brandVoice: text("brand_voice").notNull().default(defaultAgentBrandVoice),
  replyInstructions: text("reply_instructions")
    .notNull()
    .default(defaultAgentReplyInstructions),
  conversationRules: text("conversation_rules")
    .notNull()
    .default(defaultAgentConversationRules),
  defaultLanguage: varchar("default_language", { length: 40 }).notNull().default("Indonesian"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("organizations_owner_user_id_unique").on(table.ownerUserId),
  uniqueIndex("organizations_telegram_webhook_secret_unique").on(table.telegramWebhookSecret),
]);

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (table) => [
    primaryKey({
      columns: [table.provider, table.providerAccountId],
    }),
  ],
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.identifier, table.token],
    }),
  ],
);

export const authenticators = pgTable(
  "authenticator",
  {
    credentialID: text("credentialID").notNull().unique(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerAccountId: text("providerAccountId").notNull(),
    credentialPublicKey: text("credentialPublicKey").notNull(),
    counter: integer("counter").notNull(),
    credentialDeviceType: text("credentialDeviceType").notNull(),
    credentialBackedUp: boolean("credentialBackedUp").notNull(),
    transports: text("transports"),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.credentialID],
    }),
  ],
);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    telegramUserId: varchar("telegram_user_id", { length: 64 }).notNull(),
    name: varchar("name", { length: 160 }),
    phone: varchar("phone", { length: 64 }),
    intentScore: integer("intent_score").notNull().default(0),
    qualificationStatus: qualificationStatusEnum("qualification_status").notNull().default("new"),
    qualificationSummary: jsonb("qualification_summary").$type<QualificationSummary>().notNull().default({} as QualificationSummary),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("leads_org_telegram_user_unique").on(table.organizationId, table.telegramUserId),
    index("leads_organization_id_idx").on(table.organizationId),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    sender: messageSenderEnum("sender").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("messages_lead_id_idx").on(table.leadId),
    index("messages_organization_id_idx").on(table.organizationId),
  ],
);

export const knowledgeVault = pgTable(
  "knowledge_vault",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    knowledgeType: knowledgeTypeEnum("knowledge_type").notNull().default("product"),
    sourceName: varchar("source_name", { length: 240 }).notNull(),
    vectorId: varchar("vector_id", { length: 160 }).notNull(),
    chunkText: text("chunk_text").notNull(),
    embedding: vector("embedding", { dimensions: 768 }).notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("knowledge_vault_vector_id_unique").on(table.vectorId),
    index("knowledge_vault_organization_id_idx").on(table.organizationId),
    index("knowledge_vault_organization_type_idx").on(table.organizationId, table.knowledgeType),
    index("knowledge_vault_embedding_idx").using("hnsw", table.embedding.op("vector_cosine_ops")),
  ],
);

export const documentTemplates = pgTable(
  "document_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    documentType: documentTemplateTypeEnum("document_type").notNull(),
    starterTemplateId: varchar("starter_template_id", { length: 120 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description").notNull().default(""),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("document_templates_organization_id_idx").on(table.organizationId),
    index("document_templates_organization_type_idx").on(table.organizationId, table.documentType),
  ],
);

export const pipelineRuns = pgTable(
  "pipeline_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    trigger: varchar("trigger", { length: 40 }).notNull(),
    status: pipelineRunStatusEnum("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    durationMs: integer("duration_ms"),
    inputSummary: text("input_summary"),
    outputSummary: text("output_summary"),
    errorSummary: text("error_summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("pipeline_runs_organization_created_idx").on(table.organizationId, table.createdAt),
    index("pipeline_runs_lead_created_idx").on(table.leadId, table.createdAt),
  ],
);

export const pipelineSteps = pgTable(
  "pipeline_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => pipelineRuns.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    stepName: varchar("step_name", { length: 80 }).notNull(),
    status: pipelineStepStatusEnum("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    durationMs: integer("duration_ms"),
    model: varchar("model", { length: 120 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    errorSummary: text("error_summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("pipeline_steps_run_id_idx").on(table.runId),
    index("pipeline_steps_organization_created_idx").on(table.organizationId, table.createdAt),
    index("pipeline_steps_lead_created_idx").on(table.leadId, table.createdAt),
  ],
);

export const integrationHealthEvents = pgTable(
  "integration_health_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    service: varchar("service", { length: 80 }).notNull(),
    operation: varchar("operation", { length: 80 }).notNull(),
    status: integrationHealthStatusEnum("status").notNull(),
    errorSummary: text("error_summary"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("integration_health_events_org_checked_idx").on(table.organizationId, table.checkedAt),
    index("integration_health_events_org_service_operation_idx").on(table.organizationId, table.service, table.operation),
  ],
);

export const telegramReplyJobs = pgTable(
  "telegram_reply_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    pipelineRunId: uuid("pipeline_run_id").references(() => pipelineRuns.id, { onDelete: "set null" }),
    telegramUserId: varchar("telegram_user_id", { length: 64 }).notNull(),
    chatId: varchar("chat_id", { length: 64 }).notNull(),
    status: telegramReplyJobStatusEnum("status").notNull().default("pending"),
    runAfter: timestamp("run_after", { withTimezone: true }).notNull(),
    version: integer("version").notNull().default(1),
    lockedVersion: integer("locked_version"),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lockedBy: varchar("locked_by", { length: 120 }),
    processedUntil: timestamp("processed_until", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastErrorSummary: text("last_error_summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("telegram_reply_jobs_unique_conversation_idx").on(
      table.organizationId,
      table.telegramUserId,
      table.chatId,
    ),
    index("telegram_reply_jobs_due_idx").on(table.status, table.runAfter),
    index("telegram_reply_jobs_lead_idx").on(table.leadId),
    index("telegram_reply_jobs_pipeline_run_idx").on(table.pipelineRunId),
  ],
);

export const organizationsRelations = relations(organizations, ({ many }) => ({
  leads: many(leads),
  messages: many(messages),
  knowledgeVault: many(knowledgeVault),
  pipelineRuns: many(pipelineRuns),
  pipelineSteps: many(pipelineSteps),
  integrationHealthEvents: many(integrationHealthEvents),
  telegramReplyJobs: many(telegramReplyJobs),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [leads.organizationId],
    references: [organizations.id],
  }),
  messages: many(messages),
  pipelineRuns: many(pipelineRuns),
  pipelineSteps: many(pipelineSteps),
  telegramReplyJobs: many(telegramReplyJobs),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  lead: one(leads, {
    fields: [messages.leadId],
    references: [leads.id],
  }),
  organization: one(organizations, {
    fields: [messages.organizationId],
    references: [organizations.id],
  }),
}));

export const knowledgeVaultRelations = relations(knowledgeVault, ({ one }) => ({
  organization: one(organizations, {
    fields: [knowledgeVault.organizationId],
    references: [organizations.id],
  }),
}));

export const pipelineRunsRelations = relations(pipelineRuns, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [pipelineRuns.organizationId],
    references: [organizations.id],
  }),
  lead: one(leads, {
    fields: [pipelineRuns.leadId],
    references: [leads.id],
  }),
  steps: many(pipelineSteps),
}));

export const pipelineStepsRelations = relations(pipelineSteps, ({ one }) => ({
  run: one(pipelineRuns, {
    fields: [pipelineSteps.runId],
    references: [pipelineRuns.id],
  }),
  organization: one(organizations, {
    fields: [pipelineSteps.organizationId],
    references: [organizations.id],
  }),
  lead: one(leads, {
    fields: [pipelineSteps.leadId],
    references: [leads.id],
  }),
}));

export const integrationHealthEventsRelations = relations(integrationHealthEvents, ({ one }) => ({
  organization: one(organizations, {
    fields: [integrationHealthEvents.organizationId],
    references: [organizations.id],
  }),
}));

export const telegramReplyJobsRelations = relations(telegramReplyJobs, ({ one }) => ({
  organization: one(organizations, {
    fields: [telegramReplyJobs.organizationId],
    references: [organizations.id],
  }),
  lead: one(leads, {
    fields: [telegramReplyJobs.leadId],
    references: [leads.id],
  }),
  pipelineRun: one(pipelineRuns, {
    fields: [telegramReplyJobs.pipelineRunId],
    references: [pipelineRuns.id],
  }),
}));

export const schema = {
  organizations,
  users,
  accounts,
  sessions,
  verificationTokens,
  authenticators,
  leads,
  messages,
  knowledgeVault,
  pipelineRuns,
  pipelineSteps,
  integrationHealthEvents,
  telegramReplyJobs,
  messageSenderEnum,
  qualificationStatusEnum,
  pipelineRunStatusEnum,
  pipelineStepStatusEnum,
  integrationHealthStatusEnum,
  telegramReplyJobStatusEnum,
};
