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
import type { QualificationSummary } from "@/lib/qualification";

export const messageSenderEnum = pgEnum("message_sender", ["ai", "user", "human"]);
export const qualificationStatusEnum = pgEnum("qualification_status", [
  "new",
  "cold",
  "medium_intent",
  "high_intent",
  "closing",
]);

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerUserId: text("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  name: varchar("name", { length: 160 }).notNull(),
  telegramBotToken: text("telegram_bot_token").notNull(),
  geminiApiKey: text("gemini_api_key").notNull(),
  telegramWebhookSecret: text("telegram_webhook_secret").notNull(),
  brandVoice: text("brand_voice").notNull().default("Helpful, concise, and consultative."),
  replyInstructions: text("reply_instructions")
    .notNull()
    .default("Reply naturally, keep it concise, and ask one useful next question when appropriate."),
  conversationRules: text("conversation_rules")
    .notNull()
    .default(
      "Answer directly when the user asks a clear question. Ask one follow-up question when required information is missing. Do not ask multiple questions at once.",
    ),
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
    index("knowledge_vault_embedding_idx").using("hnsw", table.embedding.op("vector_cosine_ops")),
  ],
);

export const organizationsRelations = relations(organizations, ({ many }) => ({
  leads: many(leads),
  messages: many(messages),
  knowledgeVault: many(knowledgeVault),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [leads.organizationId],
    references: [organizations.id],
  }),
  messages: many(messages),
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
  messageSenderEnum,
  qualificationStatusEnum,
};
