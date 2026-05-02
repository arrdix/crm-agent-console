# Aura

## RAG-Powered AI Messaging Agent

[Live demo](https://crm-agent-console.vercel.app/) · [Repository](https://github.com/arrdix/crm-agent-console)

Aura is a multi-channel AI messaging console for handling WhatsApp and Telegram enquiries. It retrieves relevant knowledge-base context, generates grounded replies, captures lead-qualification signals, and exposes each AI workflow for review.

## Why it exists

Customer enquiries arrive across messaging channels, while the information needed to answer them is often scattered across product documents, company information, and active promotions. Teams need fast responses without losing consistency, context, or visibility into how an AI response was produced.

Aura brings those concerns into one workspace: a live inbox, a managed knowledge vault, an AI reply pipeline, and per-run traces.

## Capabilities

- Receive and respond to WhatsApp and Telegram conversations from a shared inbox.
- Ground replies with retrieval-augmented generation (RAG): knowledge content is chunked, embedded with Gemini, stored in PostgreSQL with pgvector, and retrieved for each response.
- Filter obvious spam and extract lead signals for intent, budget, timeline, and authority.
- Configure the AI agent's tone and business context.
- Monitor each message pipeline through traces for spam checks, lead extraction, knowledge retrieval, reply generation, and delivery.
- Push live inbox and trace updates with Pusher Channels, with polling as a fallback.
- Upload PDF and DOCX knowledge sources and create invoice, offering, and promotional PDF templates.

## How the reply pipeline works

```text
WhatsApp / Telegram
        ↓
Inbound webhook → Postgres-backed debounce queue
        ↓
Spam check → lead extraction → knowledge retrieval (RAG) → Gemini reply
        ↓
Reply delivery + live inbox update + pipeline trace
```

## Tech stack

- **Application:** TypeScript, Next.js 16, React 19
- **UI:** Tailwind CSS, Radix UI, Lucide
- **Authentication:** NextAuth with Google OAuth
- **Data:** PostgreSQL, pgvector, Drizzle ORM, postgres.js
- **AI and RAG:** Google Gemini API and embeddings
- **Realtime:** Pusher Channels
- **Messaging:** Telegram Bot API and a WhatsApp gateway
- **Documents:** PDF/DOCX ingestion, Puppeteer-based PDF generation
- **Validation:** Zod

> tRPC, TanStack Query, Mastra, and the Vercel AI SDK are installed but are not part of the active application flow.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Next.js development server. |
| `npm run build` | Build the production application. |
| `npm run lint` | Run ESLint. |
| `npm run db:setup` | Enable the PostgreSQL `vector` extension. |
| `npm run db:generate` | Generate Drizzle migrations from the schema. |
| `npm run db:migrate` | Apply Drizzle migrations. |
| `npm run db:seed` | Seed a development organization and Telegram configuration. |
