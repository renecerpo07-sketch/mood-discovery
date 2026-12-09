import { fail, ok } from "@/lib/api/respond";
import { forYou } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";

export async function GET() {
  try {
    const taste = await getTasteContext();
    return ok(await forYou(taste.profile, [...taste.saved, ...taste.disliked], taste.serendipity));
  } catch (err) {
    return fail(err);
  }
}
