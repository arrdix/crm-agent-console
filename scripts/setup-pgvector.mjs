import postgres from "postgres";
import { explainDatabaseConnectionError, getDatabaseUrl, loadLocalEnv } from "./env.mjs";

loadLocalEnv();

const databaseUrl = getDatabaseUrl();

if (!databaseUrl) {
  throw new Error("DATABASE_URL or SUPABASE_SESSION_POOLER_URL is not configured.");
}

const usesPooler = databaseUrl.includes("pooler.supabase.com");
const sql = postgres(databaseUrl, { max: 1, prepare: !usesPooler });

try {
  await sql`create extension if not exists vector`;
  console.log("pgvector extension is ready.");
} catch (error) {
  console.error(explainDatabaseConnectionError(error));
  process.exitCode = 1;
} finally {
  await sql.end();
}
