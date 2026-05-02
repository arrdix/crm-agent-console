import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

function loadLocalEnv() {
  const envFiles = [
    ".env.local",
    ".env.production.local",
    ".env.production",
    ".env",
    ".vercel/.env.production.local",
    ".vercel/.env.preview.local",
    ".vercel/.env.development.local",
  ];

  for (const envFilePath of envFiles) {
    if (!existsSync(envFilePath)) {
      continue;
    }

    const envFile = readFileSync(envFilePath, "utf8");

    for (const line of envFile.split(/\r?\n/)) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
        continue;
      }

      const [key, ...valueParts] = trimmed.split("=");
      const value = valueParts.join("=").replace(/^["']|["']$/g, "");

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

loadLocalEnv();

const databaseUrl =
  process.env.SUPABASE_SESSION_POOLER_URL ||
  process.env.SUPABASE_TRANSACTION_POOLER_URL ||
  process.env.DATABASE_URL ||
  "";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
