import { fail, ok, params } from "@/lib/api/respond";
import { searchAll, searchCategory } from "@/lib/services/catalog";
import { searchQuerySchema } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  try {
    const p = searchQuerySchema.parse(params(req));
    if (p.category === "all") return ok(await searchAll(p.q), 300);
    return ok(await searchCategory(p.category, p.q, p), 300);
  } catch (err) {
    return fail(err);
  }
}
