import { localized } from "@/lib/i18n-request";
import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { surprise } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";

/** Never repeats saved or dismissed content. */
async function handleGET(req: Request) {
  try {
    const { category } = z.object({ category: z.enum(["music", "movies", "series", "books"]).optional() }).parse(params(req));
    const taste = await getTasteContext();
    return ok(await surprise({ profile: taste.profile, exclude: [...taste.saved, ...taste.disliked, ...taste.dismissed], serendipity: taste.serendipity, category }));
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
