import { z } from "zod";
import { fail, ok, params } from "@/lib/api/respond";
import { getItem } from "@/lib/services/catalog";
import { refSchema } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  try {
    const { ref } = z.object({ ref: refSchema }).parse(params(req));
    return ok(await getItem(ref), 3600);
  } catch (err) {
    return fail(err);
  }
}
