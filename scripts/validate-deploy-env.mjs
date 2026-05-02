import { getDatabaseUrl, loadLocalEnv } from "./env.mjs";

loadLocalEnv();

const databaseUrl = getDatabaseUrl();

if (!databaseUrl) {
  console.error(
    [
      "::error title=Missing database URL::Set SUPABASE_SESSION_POOLER_URL, SUPABASE_TRANSACTION_POOLER_URL, or DATABASE_URL in the Vercel Production environment.",
      "The GitHub Actions deploy workflow pulls Vercel Production env into .env.local before running migrations.",
    ].join("\n"),
  );
  process.exit(1);
}

console.log("Database URL is configured for migrations.");
