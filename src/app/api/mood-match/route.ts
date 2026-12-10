import { localized } from "@/lib/i18n-request";
import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { EXPERIENCES, moodMatch, type Experience } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";
import { moodSchema } from "@/lib/validation/schemas";

const schema = z.object({
  mood: moodSchema,
  category: z.enum(["music", "movies", "series", "books"]).optional(),
  energy: z.coerce.number().int().min(1).max(5).optional(),
  experience: z.enum(Object.keys(EXPERIENCES) as [Experience, ...Experience[]]).optional(),
});

async function handleGET(req: Request) {
  try {
    const p = schema.parse(params(req));
    const taste = await getTasteContext();
    return ok(await moodMatch({ ...p, profile: taste.profile, exclude: [...taste.saved, ...taste.disliked, ...taste.dismissed] }));
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
