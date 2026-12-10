import { localized } from "@/lib/i18n-request";
import { z } from "zod";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api/respond";
import { getUser } from "@/lib/supabase/server";
import { categorySchema, refSchema } from "@/lib/validation/schemas";
import { ALL_DIMS } from "@/lib/semantics/vocab";
import { ASPECTS } from "@/lib/semantics/taste";

/**
 * Recommendation feedback ("Me interesa", "No es para mí", "Ya lo conozco", "Más como esto",
 * "Algo diferente", "Explícame por qué", "Guardar", "¿Qué te gustó?").
 * Written with the user's own session (RLS: only their rows). The vector is the semantic
 * analysis the card was shown with; it is validated against the known dimensions.
 */
const DIMS = new Set<string>(ALL_DIMS);
const aspect = z.enum(ASPECTS);
const body = z.object({
  ref: refSchema,
  seed: z.string().max(120).optional(),
  category: categorySchema,
  title: z.string().min(1).max(400),
  creators: z.array(z.string().max(200)).max(12).default([]),
  action: z.enum(["interested", "not_for_me", "known", "more_like", "different", "explain", "saved", "aspects"]),
  liked: z.array(aspect).max(8).default([]),
  disliked: z.array(aspect).max(8).default([]),
  vector: z.record(z.string(), z.number().min(0).max(1)).default({}),
  score: z.number().min(0).max(1).optional(),
});

async function handlePOST(req: Request) {
  try {
    const session = await getUser();
    if (!session) return NextResponse.json({ error: "auth.required", code: "unauthorized" }, { status: 401 });
    const b = body.parse(await req.json());
    const vector = Object.fromEntries(
      Object.entries(b.vector)
        .filter(([d]) => DIMS.has(d))
        .sort((x, y) => y[1] - x[1])
        .slice(0, 24)
        .map(([d, w]) => [d, Math.round(w * 1000) / 1000]),
    );
    const { error } = await session.supabase.from("recommendation_feedback").insert({
      item_ref: b.ref,
      seed_ref: b.seed ?? null,
      category: b.category,
      title: b.title,
      creators: b.creators,
      action: b.action,
      aspects_liked: b.liked,
      aspects_disliked: b.disliked,
      vector,
      score: b.score ?? null,
    });
    if (error) {
      // 42P01 / PGRST205: table not created yet (migration pending) — say so instead of pretending.
      const missing = error.code === "42P01" || error.code === "PGRST205";
      return NextResponse.json({ error: missing ? "feedback.unavailable" : "feedback.failed", code: missing ? "not_configured" : "internal" }, { status: missing ? 503 : 500 });
    }
    return ok({ saved: true });
  } catch (err) {
    return fail(err);
  }
}

export const POST = localized(handlePOST);
