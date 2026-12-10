import { AsyncLocalStorage } from "node:async_hooks";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, negotiate, type Locale } from "@/i18n/config";
import { getDict } from "@/i18n/dictionaries";
import { createT } from "@/i18n/translate";

/**
 * Request-scoped interface language for server code that produces text (recommendation
 * explanations) or asks providers for localized metadata (TMDB, Wikipedia).
 */
const store = new AsyncLocalStorage<Locale>();

export function requestLocale(): Locale {
  return store.getStore() ?? DEFAULT_LOCALE;
}

export function runWithLocale<T>(locale: Locale, fn: () => T): T {
  return store.run(locale, fn);
}

export function serverT(locale: Locale = requestLocale()) {
  return createT(getDict(locale), locale);
}

/** ?lang= (set by the client so CDN caches vary per language) → cookie → Accept-Language. */
export function localeFromRequest(req: Request): Locale {
  const q = new URL(req.url).searchParams.get("lang");
  if (isLocale(q)) return q;
  const cookie = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\s*)${LOCALE_COOKIE}=([a-z]{2})`))?.[1];
  if (isLocale(cookie)) return cookie;
  return negotiate(req.headers.get("accept-language"));
}

/** Wraps a route handler so everything it calls sees the request's language. */
export function localized<A extends unknown[], R>(handler: (req: Request, ...rest: A) => Promise<R>) {
  return (req: Request, ...rest: A) => runWithLocale(localeFromRequest(req), () => handler(req, ...rest));
}
