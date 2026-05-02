import { existsSync, readFileSync } from "node:fs";

const envFiles = [
  ".env.local",
  ".env.production.local",
  ".env.production",
  ".env",
  ".vercel/.env.production.local",
  ".vercel/.env.preview.local",
  ".vercel/.env.development.local",
];

export function parseEnvFile(envFilePath) {
  if (!existsSync(envFilePath)) {
    return [];
  }

  const envFile = readFileSync(envFilePath, "utf8");
  const entries = [];

  for (const line of envFile.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
      continue;
    }

    const [key, ...valueParts] = trimmed.split("=");
    const value = valueParts.join("=").replace(/^["']|["']$/g, "");

    entries.push([key, value]);
  }

  return entries;
}

export function getEnvFileSummaries() {
  return envFiles
    .filter((envFilePath) => existsSync(envFilePath))
    .map((envFilePath) => ({
      path: envFilePath,
      keys: parseEnvFile(envFilePath).map(([key]) => key),
    }));
}

export function loadLocalEnv() {
  for (const envFilePath of envFiles) {
    for (const [key, value] of parseEnvFile(envFilePath)) {
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

export function getDatabaseUrl() {
  return (
    process.env.SUPABASE_SESSION_POOLER_URL ||
    process.env.SUPABASE_TRANSACTION_POOLER_URL ||
    process.env.DATABASE_URL ||
    ""
  );
}

export function explainDatabaseConnectionError(error) {
  if (error?.code === "ENOTFOUND") {
    return [
      `Could not resolve database host: ${error.hostname}`,
      "If this is a Supabase direct database host, use the Session Pooler connection string instead.",
      "Set SUPABASE_SESSION_POOLER_URL in the active environment and rerun the command.",
    ].join("\n");
  }

  return error?.message ?? String(error);
}
