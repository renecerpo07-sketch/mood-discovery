import { localized } from "@/lib/i18n-request";
import { fail, ok } from "@/lib/api/respond";
import { discovery } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";

async function handleGET() {
  try {
    const taste = await getTasteContext();
    return ok(await discovery(taste.profile, [...taste.saved, ...taste.disliked, ...taste.dismissed]));
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
