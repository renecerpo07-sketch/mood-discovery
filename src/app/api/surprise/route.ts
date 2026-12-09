import { fail, ok } from "@/lib/api/respond";
import { surprise } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";

/** Never repeats saved or dismissed content. */
export async function GET() {
  try {
    const taste = await getTasteContext();
    return ok(await surprise({ profile: taste.profile, exclude: [...taste.saved, ...taste.disliked], serendipity: taste.serendipity }));
  } catch (err) {
    return fail(err);
  }
}
