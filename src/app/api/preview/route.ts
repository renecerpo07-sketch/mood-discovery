import { localized } from "@/lib/i18n-request";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, params } from "@/lib/api/respond";
import { previewUrl } from "@/lib/providers/deezer";

/**
 * 30-second Deezer preview for a track. Deezer signs preview URLs for ~15 minutes, so the
 * player always asks here and is redirected to a fresh, official URL (never stored by MOOD).
 */
async function handleGET(req: Request) {
  try {
    const { ref } = z.object({ ref: z.string().regex(/^deezer:track:\d{1,20}$/, "Referencia no válida") }).parse(params(req));
    const url = await previewUrl(ref.split(":")[2]);
    const host = new URL(url).hostname;
    if (!host.endsWith(".dzcdn.net")) throw new z.ZodError([{ code: "custom", message: "Vista previa no válida", path: ["ref"], input: url }]);
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    return fail(err);
  }
}

export const GET = localized(handleGET);
