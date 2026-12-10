import { localized } from "@/lib/i18n-request";
import { ok } from "@/lib/api/respond";
import { providerStatus } from "@/lib/env";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function handleGET(_req: Request) {
  return ok({ ...providerStatus(), supabase: isSupabaseConfigured });
}

export const GET = localized(handleGET);
