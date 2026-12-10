import { localized } from "@/lib/i18n-request";
import { fail, ok, params } from "@/lib/api/respond";
import { searchAll, searchCategory } from "@/lib/services/catalog";
import { searchQuerySchema } from "@/lib/validation/schemas";

async function handleGET(req: Request) {
  try {
    const p = searchQuerySchema.parse(params(req));
    if (p.category === "all") return ok(await searchAll(p.q), 300);
    return ok(await searchCategory(p.category, p.q, p), 300);
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
