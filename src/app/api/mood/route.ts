import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { moodFeed } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";
import { moodSchema } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  try {
    const { mood, page } = z.object({ mood: moodSchema, page: z.coerce.number().int().min(1).max(20).default(1) }).parse(params(req));
    const taste = await getTasteContext();
    return ok(await moodFeed(mood, { profile: taste.profile, exclude: taste.disliked, page }));
  } catch (err) {
    return fail(err);
  }
}
