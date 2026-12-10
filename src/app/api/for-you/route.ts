import { localized } from "@/lib/i18n-request";
import { fail, ok } from "@/lib/api/respond";
import { forYou } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";

async function handleGET(_req: Request) {
  try {
    const taste = await getTasteContext();
    return ok(await forYou(taste.profile, [...taste.saved, ...taste.disliked, ...taste.dismissed], taste.serendipity));
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
