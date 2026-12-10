import { localized } from "@/lib/i18n-request";
import { fail, ok, params } from "@/lib/api/respond";
import { browse } from "@/lib/services/catalog";
import { browseSchema } from "@/lib/validation/schemas";

async function handleGET(req: Request) {
  try {
    const { category, ...o } = browseSchema.parse(params(req));
    return ok(await browse(category, o), 900);
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
