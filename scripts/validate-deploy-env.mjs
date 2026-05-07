import { appendFileSync } from "node:fs";
import { getDatabaseUrl, getEnvFileSummaries, loadLocalEnv } from "./env.mjs";

const databaseUrlKeys = ["SUPABASE_SESSION_POOLER_URL", "SUPABASE_TRANSACTION_POOLER_URL", "DATABASE_URL"];
const requiredRuntimeKeys = ["CRON_SECRET"];

function getDatabaseUrlStatus() {
  return databaseUrlKeys.map((key) => {
    const value = process.env[key];

    if (value === undefined) {
      return `${key}=missing`;
    }

    return `${key}=${value.trim() ? "set" : "empty"}`;
  });
}

loadLocalEnv();

const databaseUrl = getDatabaseUrl();
const envFileSummaries = getEnvFileSummaries();
const missingRuntimeKeys = requiredRuntimeKeys.filter((key) => !process.env[key]?.trim());

if (!databaseUrl) {
  if (envFileSummaries.length) {
    console.error("Pulled env files and keys, without values:");
    for (const summary of envFileSummaries) {
      console.error(`- ${summary.path}: ${summary.keys.join(", ") || "(no keys)"}`);
    }
  } else {
    console.error("No local env files were found after pulling Vercel environment variables.");
  }

  console.error(
    [
      `Database URL status: ${getDatabaseUrlStatus().join(", ")}`,
      "::error title=Missing database URL::Set a non-empty SUPABASE_SESSION_POOLER_URL, SUPABASE_TRANSACTION_POOLER_URL, or DATABASE_URL value in the Vercel Production environment.",
      "The GitHub Actions deploy workflow pulls Vercel Production env into .env.local before running migrations.",
    ].join("\n"),
  );
  process.exit(1);
}

if (missingRuntimeKeys.length) {
  console.error(
    [
      `Missing runtime environment variables: ${missingRuntimeKeys.join(", ")}`,
      "::error title=Missing cron worker secret::Set CRON_SECRET in the Vercel Production environment.",
      "Supabase Cron uses this secret to call the messaging reply worker endpoint.",
    ].join("\n"),
  );
  process.exit(1);
}

if (process.env.GITHUB_ENV) {
  appendFileSync(process.env.GITHUB_ENV, `DATABASE_URL<<DEPLOY_DATABASE_URL\n${databaseUrl}\nDEPLOY_DATABASE_URL\n`);
}

console.log("Database URL and cron worker secret are configured for deployment.");
