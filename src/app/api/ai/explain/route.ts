import { localized, requestLocale } from "@/lib/i18n-request";
import { z } from "zod";
import { NextResponse } from "next/server";
import { fail } from "@/lib/api/respond";
import { env } from "@/lib/env";
import { getItem } from "@/lib/services/catalog";
import { similarity } from "@/lib/recommendations/engine";
import { refSchema } from "@/lib/validation/schemas";

/**
 * OPTIONAL semantic explanation through an AI provider (Anthropic Messages API).
 * Disabled unless a key is configured: server-side ANTHROPIC_API_KEY, or the user's own key
 * sent in the `x-user-ai-key` header (stored only in their browser, never in our database).
 * Only public catalog metadata (titles, genres, synopsis) is sent — never user data.
 */
const body = z.object({ seed: refSchema, candidate: refSchema });
const LANG_NAME: Record<string, string> = { es: "Spanish", en: "English", zh: "Simplified Chinese", ja: "Japanese", ru: "Russian" };

async function handlePOST(req: Request) {
  try {
    const key = req.headers.get("x-user-ai-key")?.trim() || env.aiKey;
    if (!key) {
      return NextResponse.json({ error: "La integración de IA no está activada. Añade tu clave en Ajustes.", code: "not_configured" }, { status: 503 });
    }
    const { seed, candidate } = body.parse(await req.json());
    const [a, b] = await Promise.all([getItem(seed), getItem(candidate)]);
    const metrics = similarity(a.item, b.item);
    const describe = (i: typeof a.item) =>
      `${i.title} (${i.category}, ${i.year ?? "n.d."}) — creators: ${i.creators.join(", ") || "n/a"}; genres: ${i.genres.join(", ") || "n/a"}; synopsis: ${(i.description ?? "").slice(0, 500)}`;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: env.aiModel,
        max_tokens: 220,
        messages: [
          {
            role: "user",
            content: `You are MOOD's cultural editor. Write in ${LANG_NAME[requestLocale()] ?? "Spanish"}, in 2 sentences (max 60 words): explain why someone who enjoyed A might like B. Be concrete about atmosphere, themes and tone. Do not invent facts that are not given here.\nA: ${describe(a.item)}\nB: ${describe(b.item)}\nComputed overlaps: ${metrics.sharedThemes.join(", ") || "none clear"}.`,
          },
        ],
      }),
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.status === 401 ? "Clave de IA no válida" : "El proveedor de IA no respondió", code: "upstream" }, { status: 502 });
    }
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((c) => c.type === "text")?.text?.trim() ?? "";
    return NextResponse.json({ explanation: text, model: env.aiModel }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    return fail(err);
  }
}

export const POST = localized(handlePOST);
