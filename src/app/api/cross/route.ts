import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { crossDiscovery } from "@/lib/services/catalog";
import { getTasteContext } from "@/lib/database/taste";
import { refSchema } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  try {
    const { ref } = z.object({ ref: refSchema }).parse(params(req));
    const taste = await getTasteContext();
    return ok(await crossDiscovery(ref, { profile: taste.profile, exclude: taste.disliked }));
  } catch (err) {
    return fail(err);
  }
}
