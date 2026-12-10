import { localized } from "@/lib/i18n-request";
import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { daily } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";
import { moodSchema } from "@/lib/validation/schemas";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mood: moodSchema.optional(),
});

/** One song, one movie, one series and one book for the given day (visitor's local date). */
async function handleGET(req: Request) {
  try {
    const p = schema.parse(params(req));
    const date = p.date ?? new Date().toISOString().slice(0, 10);
    const taste = await getTasteContext();
    return ok(await daily(date, { mood: p.mood, profile: taste.profile, exclude: [...taste.saved, ...taste.disliked, ...taste.dismissed] }), taste.signedIn ? 0 : 3600);
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
