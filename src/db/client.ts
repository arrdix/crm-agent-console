import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { schema } from "@/db/schema";

const connectionString =
  process.env.SUPABASE_SESSION_POOLER_URL ||
  process.env.SUPABASE_TRANSACTION_POOLER_URL ||
  process.env.DATABASE_URL;
const usesPooler = connectionString?.includes("pooler.supabase.com") ?? false;
const usesSupabase = connectionString?.includes(".supabase.com") ?? false;

export const queryClient = connectionString
  ? postgres(connectionString, {
      connect_timeout: 10,
      idle_timeout: 20,
      max: 3,
      max_lifetime: 60 * 10,
      prepare: !usesPooler,
      ssl: usesSupabase ? "require" : undefined,
    })
  : null;

export const db = queryClient
  ? drizzle(queryClient, { schema })
  : null;
