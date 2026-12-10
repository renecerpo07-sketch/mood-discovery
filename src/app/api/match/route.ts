import { localized } from "@/lib/i18n-request";
import { fail, ok, params } from "@/lib/api/respond";
import { getItem } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";
import { compare } from "@/lib/recommendations/engine";
import { compareSchema } from "@/lib/validation/schemas";

async function handleGET(req: Request) {
  try {
    const { a, b } = compareSchema.parse(params(req));
    const [da, db, taste] = await Promise.all([getItem(a), getItem(b), getTasteContext()]);
    return ok({ a: da.item, b: db.item, result: compare(da.item, db.item, taste.profile), personalized: taste.signedIn });
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
