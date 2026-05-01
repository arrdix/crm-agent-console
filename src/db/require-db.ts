import { db } from "@/db/client";

export function requireDb() {
  if (!db) {
    throw new Error("DATABASE_URL or SUPABASE_SESSION_POOLER_URL is not configured.");
  }

  return db;
}
