import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";
import { supabaseSecretKey } from "@/lib/env";

let client: SupabaseClient | null | undefined;

/**
 * Server-only client with the Supabase secret key, used ONLY for the shared catalog tables
 * (work_semantics, semantic_relations) that no browser may write. Null when the key is not set.
 */
export function getAdminSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const key = supabaseSecretKey();
  client = SUPABASE_URL && key ? createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}
