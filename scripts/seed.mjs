import postgres from "postgres";
import { explainDatabaseConnectionError, getDatabaseUrl, loadLocalEnv } from "./env.mjs";

loadLocalEnv();

const databaseUrl = getDatabaseUrl();
const requiredEnv = ["GEMINI_API_KEY", "TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET"];
const missing = requiredEnv.filter((key) => !process.env[key]);

if (!databaseUrl) {
  missing.unshift("DATABASE_URL or SUPABASE_SESSION_POOLER_URL");
}

if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
}

const usesPooler = databaseUrl.includes("pooler.supabase.com");
const sql = postgres(databaseUrl, { max: 1, prepare: !usesPooler });

try {
  await sql`create extension if not exists vector`;

  const [organization] = await sql`
    insert into organizations (
      id,
      name,
      telegram_bot_token,
      gemini_api_key,
      telegram_webhook_secret,
      brand_voice
    )
    values (
      ${process.env.SEED_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001"},
      ${process.env.SEED_ORGANIZATION_NAME ?? "Acme CRM"},
      ${process.env.TELEGRAM_BOT_TOKEN},
      ${process.env.GEMINI_API_KEY},
      ${process.env.TELEGRAM_WEBHOOK_SECRET},
      ${process.env.SEED_ORGANIZATION_BRAND_VOICE ?? "Helpful, concise, and consultative."}
    )
    on conflict (id) do update set
      name = excluded.name,
      telegram_bot_token = excluded.telegram_bot_token,
      gemini_api_key = excluded.gemini_api_key,
      telegram_webhook_secret = excluded.telegram_webhook_secret,
      brand_voice = excluded.brand_voice,
      updated_at = now()
    returning id, name
  `;

  console.log(`Seeded organization ${organization.name} (${organization.id})`);
} catch (error) {
  console.error(explainDatabaseConnectionError(error));
  process.exitCode = 1;
} finally {
  await sql.end();
}
