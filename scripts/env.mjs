import { existsSync, readFileSync } from "node:fs";

export function loadLocalEnv() {
  if (!existsSync(".env.local")) {
    return;
  }

  const envFile = readFileSync(".env.local", "utf8");

  for (const line of envFile.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
      continue;
    }

    const [key, ...valueParts] = trimmed.split("=");
    const value = valueParts.join("=").replace(/^["']|["']$/g, "");

    process.env[key] ??= value;
  }
}

export function getDatabaseUrl() {
  return process.env.SUPABASE_SESSION_POOLER_URL || process.env.DATABASE_URL || "";
}

export function explainDatabaseConnectionError(error) {
  if (error?.code === "ENOTFOUND") {
    return [
      `Could not resolve database host: ${error.hostname}`,
      "If this is a Supabase direct database host, use the Session Pooler connection string instead.",
      "Set SUPABASE_SESSION_POOLER_URL in .env.local and rerun the command.",
    ].join("\n");
  }

  return error?.message ?? String(error);
}
