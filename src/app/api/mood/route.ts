import { localized } from "@/lib/i18n-request";
import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { moodBlend } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";
import { moodSchema } from "@/lib/validation/schemas";

/** ?mood=calm or ?moods=calm,dreamy (up to 3 moods blended). */
const schema = z.object({
  mood: moodSchema.optional(),
  moods: z.string().max(80).optional().transform((v) => (v ? v.split(",").filter(Boolean) : [])).pipe(z.array(moodSchema).max(3)),
  page: z.coerce.number().int().min(1).max(20).default(1),
}).refine((x) => x.mood || x.moods.length, { message: "mood required" });

async function handleGET(req: Request) {
  try {
    const { mood, moods, page } = schema.parse(params(req));
    const taste = await getTasteContext();
    const ids = moods.length ? moods : [mood!];
    return ok(await moodBlend(ids, { profile: taste.profile, exclude: taste.disliked, page }), taste.signedIn ? 0 : 900);
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
