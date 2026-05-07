# Aura Product Specification

Aura is a CRM AI agent console for companies that receive sales conversations through Telegram. It captures inbound Telegram messages, creates lead records, lets a Gemini-powered sales agent respond, qualifies each lead, searches uploaded company documents before answering, and records operational traces for review.

This document is written for Product, Operations, and Business teams. It describes the current application behavior, not code-level implementation details.

## Product Goal

Aura gives a company one authenticated workspace for Telegram sales conversations handled by an AI sales agent.

The console is designed to:

- Receive Telegram messages from prospects.
- Create or update lead records automatically.
- Store inbound prospect messages and outbound AI messages.
- Batch quick successive messages before the AI replies.
- Let an AI agent answer using company-specific behavior settings.
- Score and qualify leads from the conversation.
- Search uploaded company knowledge before replying.
- Generate and send offering PDFs when the AI decides an offer document is ready.
- Show dashboard analytics for lead quality, message activity, latency, trace health, knowledge usage, PDF delivery, and integration health.
- Show trace logs so internal users can inspect what the AI pipeline did.

## Primary User Flow

1. A user signs in with Google.
2. Aura checks whether the signed-in user owns a company workspace.
3. If no workspace exists, the user completes onboarding.
4. During onboarding, the user enters company name, default reply language, agent behavior, Telegram bot token, and Telegram webhook secret.
5. Aura saves the workspace and attempts to register the Telegram webhook against the configured public app URL.
6. When a Telegram prospect sends a text message, Aura receives it through the webhook.
7. Aura identifies the company from Telegram's webhook secret header.
8. Aura creates or updates the lead tied to that Telegram user.
9. Aura stores the incoming message.
10. Aura stores a Postgres reply job due one minute later so multiple messages from the same prospect can be processed as one reply batch.
11. The AI pipeline checks for spam, updates lead qualification, searches the Knowledge Vault, generates one or two reply messages, sends replies through Telegram, optionally generates and sends an offering PDF, and records a pipeline trace.
12. Internal users review dashboard analytics, leads, inbox conversations, agent settings, knowledge files, and traces from the web console.

## App Navigation

The main authenticated console navigation currently includes:

- Dashboard.
- Leads.
- Live Inbox.
- Agent.
- Knowledge.
- Traces.

Team and Integrations screens still exist in the codebase as demo-oriented pages, but they are not part of the current primary dashboard navigation.

## App Areas

### Sign In

Users sign in with Google before accessing the console. After sign-in, users with an existing company workspace are sent to the dashboard. Users without a workspace are sent to onboarding.

Status: live authentication-backed area.

### Onboarding

Onboarding creates or updates the user's company workspace and collects the first version of the agent setup.

The user enters:

- Company name.
- Default language: Indonesian or English.
- Brand voice.
- Reply instructions.
- Conversation rules.
- Telegram bot token.
- Telegram webhook secret.

Aura saves these settings and attempts to register the Telegram webhook. Gemini uses the application-level `GEMINI_API_KEY` environment variable for all companies. Webhook registration uses the configured public app base URL and records a Telegram webhook health event as success or failure.

Status: live data-backed area. Webhook registration depends on valid Telegram credentials and a reachable public app URL.

### Dashboard

The dashboard is now data-backed for the active organization. It shows operational analytics derived from leads, messages, pipeline traces, knowledge retrieval metadata, delivered offering PDFs, and integration health events.

Current dashboard sections include:

- Lead qualification overview: total leads, budget-qualified count, timeline-qualified count, intent score distribution, and high-intent conversion velocity.
- Message trends: daily Telegram message volume for the last 30 days and hourly activity distribution.
- Pipeline signals: response latency, offering PDFs delivered, spam-vs-value ratio, trace success/failure/drop rates, and API health.
- Failure and knowledge analysis: step-level failure analysis and top retrieved Knowledge Vault sources.

Status: live data-backed analytics area. Empty states appear until enough operational data exists.

### Leads

The Leads page shows CRM lead records created from Telegram conversations. Leads include the Telegram identity, lead name, phone when discovered, intent score, qualification status, and qualification pillar details.

Qualification is based on four pillars:

- Intent.
- Budget.
- Timeline.
- Authority.

Each pillar can be unknown, identified, or negated. Aura derives intent score and qualification status deterministically from the number of identified pillars:

- 0 identified pillars with no conversation: New, score 0.
- 0 or 1 identified pillar after a user message: Cold, score 10.
- 2 identified pillars: Medium Intent, score 50.
- 3 identified pillars: High Intent, score 80.
- 4 identified pillars: High Intent, score 95.

Status: live data-backed area for lead records and qualification.

### Live Inbox

The Live Inbox shows Telegram conversation threads. Users can review prospect messages, AI replies, lead identity, qualification status, and qualification pillar details.

This area is currently for review. Manual human replies from the inbox are not enabled yet.

Status: live data-backed review area. Manual reply action is not yet available.

### Agent

The Agent page lets users edit how the AI agent behaves.

Users can update:

- Brand voice.
- Reply instructions.
- Conversation rules.
- Default language.

Users can also run a test prompt to preview a Gemini reply without writing new CRM data. The preview uses draft settings from the form and can retrieve relevant Knowledge Vault chunks.

Status: live data-backed area for behavior settings and reply preview.

### Knowledge Vault

Knowledge Vault lets users upload company documents that the AI agent can search before replying.

Supported upload formats:

- TXT.
- Markdown.
- PDF.
- DOCX.

Aura extracts readable text, splits it into searchable chunks, creates Gemini embeddings, and stores those chunks in the vector index. The UI shows uploaded sources, estimated source size, chunk count, index status, and indexed timestamp.

Status: live data-backed area.

### Traces

Traces show recent AI reply runs for Telegram messages. The trace list shows recent production Telegram reply runs; selecting a run shows status, timing, input summary, output summary, errors, and step metadata.

Trace statuses:

- Running.
- Success.
- Failed.
- Dropped.

Common trace steps:

- Spam check.
- Lead extraction.
- Knowledge retrieval.
- Reply generation.
- Telegram sending.
- Offering PDF generation.

Trace data is retained for about 30 days through periodic cleanup.

Status: live data-backed observability area.

### Team

The Team page shows mocked staff performance, role toggles, response quality metrics, and permission-style UI. It is prepared for future team analytics and role management.

Status: placeholder/demo-oriented area.

### Integrations

The Integrations page shows mocked automation rules, integration readiness cards, and summary metrics. It does not yet execute real automation flows or manage real external integrations beyond Telegram webhook registration and health recording.

Status: placeholder/demo-oriented area.

### Offering PDF Generation

Aura can generate an offering PDF from structured offer details. In the Telegram agent flow, the AI can choose an offer action:

- No offer action.
- Ask for consent.
- Collect missing offer fields.
- Generate an offering PDF.

When the action is to generate a PDF, Aura builds the offering PDF, sends it to the Telegram chat as a document, and records an AI message that the PDF was sent.

There is also an API route for generating an offering PDF from a supplied offer payload.

Status: live capability, dependent on valid offer data, PDF generation success, and successful Telegram document delivery.

### Telegram Webhook Registration

During onboarding, Aura attempts to register the company's Telegram bot webhook. Telegram messages are delivered to Aura through this webhook.

The webhook depends on:

- A valid Telegram bot token.
- A webhook secret.
- A configured public app base URL.
- A reachable `/api/webhooks/telegram` endpoint.

Aura records webhook registration health events, which feed the dashboard API health view.

Status: live capability, dependent on correct environment and Telegram credentials.

## What Happens When a Telegram Message Arrives

1. Telegram sends an update to Aura's webhook.
2. Aura reads the `x-telegram-bot-api-secret-token` header.
3. Aura finds the company whose webhook secret matches that header.
4. Aura ignores unsupported, empty, non-text, or incomplete updates.
5. Aura creates or updates the lead tied to the Telegram user.
6. Aura stores the user's message with Telegram message and chat metadata.
7. Aura upserts a durable Postgres reply job due one minute later.
8. If more messages from the same Telegram user and chat arrive before the job is due, Aura updates the same job and pushes the due time forward.
9. Supabase Cron calls Aura's secured reply worker, which claims due jobs and starts a pipeline trace.
10. Gemini checks whether the batch should be dropped as spam or abusive noise.
11. Gemini extracts lead information and updates the qualification pillars.
12. Aura derives the intent score and qualification status from identified pillars.
13. Aura searches Knowledge Vault chunks using Gemini embeddings.
14. Gemini writes one or two Telegram reply messages.
15. Aura stores the AI reply messages with model, bubble, and retrieved-knowledge metadata.
16. Aura sends the reply messages through Telegram.
17. If the AI requested an offering PDF and supplied complete offer data, Aura generates and sends the PDF as a Telegram document.
18. Aura records the trace as success, failure, or dropped.

## Data Stored by Aura

Aura stores user, company, lead, message, knowledge, trace, and integration health information.

Stored user information includes Google-authenticated account and session records.

Stored company information includes company name, owner user, agent behavior settings, default language, Telegram bot token, and webhook secret. Gemini uses the application-level `GEMINI_API_KEY` environment variable.

Stored lead information includes organization, Telegram user ID, lead name, phone when known, intent score, qualification status, qualification pillar details, and timestamps.

Stored message information includes user messages, AI messages, sender type, content, Telegram metadata, retrieved knowledge IDs, offer PDF metadata, and timestamps.

Stored knowledge information includes uploaded source name, vector ID, document chunk text, 768-dimension embedding, metadata, and indexed timestamp.

Stored trace information includes pipeline runs, step names, statuses, timing, model labels, sanitized metadata, summaries, and errors.

Stored integration health information includes service, operation, success/failure status, checked time, error summary, and metadata. Telegram webhook registration currently uses this storage.

## Stack In Plain Language

- Next.js and React power the web console.
- PostgreSQL, commonly through Supabase, stores company, lead, message, knowledge, trace, and integration health data.
- pgvector stores Knowledge Vault embeddings for similarity search.
- Drizzle is the database access layer.
- NextAuth handles Google sign-in.
- tRPC powers internal data access for dashboard, leads, messages, vault, team, and integrations routers.
- Gemini powers spam checks, lead extraction, reply generation, and document search embeddings.
- Telegram Bot API receives inbound messages and sends replies or PDF documents back to prospects.
- PDF generation creates offering letters that can be sent to leads.

## Live Data vs Demo Areas

Live data-backed areas:

- Google sign-in.
- Company onboarding.
- Telegram webhook registration and health recording.
- Telegram message intake.
- Delayed message batching.
- Lead creation and updates.
- Message history.
- AI reply generation.
- Lead qualification.
- Knowledge Vault uploads and retrieval.
- Dashboard operational analytics.
- Pipeline Traces.
- Agent behavior settings.
- Agent reply preview.
- Offering PDF generation and Telegram delivery.

Demo or placeholder-oriented areas:

- Manual inbox reply controls.
- Team management and staff analytics.
- Integrations and automation cards, aside from Telegram webhook health.

## Current Limitations

- Manual human replies from the inbox are not implemented.
- Team roles, permissions, and staff analytics are mocked.
- Integration cards and automation rules are mocked, except for Telegram webhook registration health.
- Only Telegram text messages are processed by the webhook.
- Messaging AI replies for Telegram and WhatsApp depend on Supabase Cron calling the secured reply worker once per minute.
- App base URL configuration is currently centralized in app configuration and must point to a public URL for Telegram webhook registration to work.
