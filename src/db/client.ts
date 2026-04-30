import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { schema } from "@/db/schema";

const connectionString = process.env.SUPABASE_SESSION_POOLER_URL || process.env.DATABASE_URL;
const usesPooler = connectionString?.includes("pooler.supabase.com") ?? false;

export const queryClient = connectionString
  ? postgres(connectionString, { prepare: !usesPooler })
  : null;

export const db = queryClient
  ? drizzle(queryClient, { schema })
  : null;
