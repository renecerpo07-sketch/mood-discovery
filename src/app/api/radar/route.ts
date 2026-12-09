import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { radar } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";

const schema = z.object({ section: z.enum(["trending", "gems", "new", "editorial"]) });

/** Discovery Radar sections, loaded independently so each one renders as soon as it is ready. */
export async function GET(req: Request) {
  try {
    const { section } = schema.parse(params(req));
    const taste = await getTasteContext();
    return ok(await radar(section, { profile: taste.profile, exclude: taste.disliked }), taste.signedIn ? 0 : 1800);
  } catch (err) {
    return fail(err);
  }
}
