import { ok } from "@/lib/api/respond";
import { providerStatus } from "@/lib/env";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return ok({ ...providerStatus(), supabase: isSupabaseConfigured });
}
