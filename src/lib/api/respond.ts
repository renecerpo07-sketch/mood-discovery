import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ProviderError } from "./http";

export function ok<T>(data: T, cacheSeconds = 0) {
  return NextResponse.json(data, {
    headers: cacheSeconds
      ? { "Cache-Control": `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 4}` }
      : { "Cache-Control": "private, no-store" },
  });
}

const STATUS: Record<ProviderError["code"], number> = {
  not_configured: 503,
  rate_limited: 429,
  not_found: 404,
  timeout: 504,
  upstream: 502,
};

export function fail(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json({ error: err.issues[0]?.message ?? "Parámetros no válidos", code: "invalid" }, { status: 400 });
  }
  if (err instanceof ProviderError) {
    return NextResponse.json({ error: err.message, code: err.code, provider: err.provider }, { status: STATUS[err.code] });
  }
  console.error("[api]", err);
  return NextResponse.json({ error: "Algo salió mal. Inténtalo de nuevo.", code: "internal" }, { status: 500 });
}

export function params(req: Request) {
  return Object.fromEntries(new URL(req.url).searchParams.entries());
}
