import { localized } from "@/lib/i18n-request";
import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { genres } from "@/lib/services/catalog";

async function handleGET(req: Request) {
  try {
    const { category } = z.object({ category: z.enum(["music", "movies", "series"]) }).parse(params(req));
    return ok(await genres(category), 86400);
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
