import { z } from "zod";
import { localized } from "@/lib/i18n-request";
import { fail, ok, params } from "@/lib/api/respond";
import { photosProvider, searchPhotos, PEXELS_COLORS } from "@/lib/providers/photos";
import { AESTHETICS, INSPIRATION_COLLECTIONS } from "@/lib/inspiration";
import { MOOD_BY_ID, isMoodId } from "@/lib/recommendations/moods";

const schema = z.object({
  q: z.string().trim().max(80).optional(),
  collection: z.enum(INSPIRATION_COLLECTIONS.map((c) => c.id) as [string, ...string[]]).optional(),
  mood: z.string().refine(isMoodId, "invalid mood").optional(),
  aesthetic: z.enum(AESTHETICS.map((a) => a.id) as [string, ...string[]]).optional(),
  color: z.enum(PEXELS_COLORS).optional(),
  orientation: z.enum(["landscape", "portrait", "square"]).optional(),
  media: z.enum(["photo", "video"]).optional(),
  page: z.coerce.number().int().min(1).max(20).default(1),
  per: z.coerce.number().int().min(1).max(40).default(24),
});

/**
 * Real photography for Visual Inspiration. Pexels (official API, server-side key) when
 * PEXELS_API_KEY is set, Openverse (Creative Commons, no key) otherwise. Photos are always
 * credited and linked to their source; they are never presented as covers or posters.
 */
async function handleGET(req: Request) {
  try {
    const p = schema.parse(params(req));
    const parts = [
      p.q,
      p.collection ? INSPIRATION_COLLECTIONS.find((c) => c.id === p.collection)?.query : null,
      p.mood && isMoodId(p.mood) ? MOOD_BY_ID[p.mood].photo : null,
      p.aesthetic ? AESTHETICS.find((a) => a.id === p.aesthetic)?.query : null,
    ].filter(Boolean);
    const query = parts.join(" ") || "cinematic mood";
    const page = await searchPhotos(query, { page: p.page, perPage: p.per, color: p.color, orientation: p.orientation, media: p.media });
    return ok({ ...page, query, configured: photosProvider() }, 3600);
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
