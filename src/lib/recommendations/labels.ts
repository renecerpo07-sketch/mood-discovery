import "server-only";
import { serverT } from "@/lib/i18n-request";
import { LOCALE_TAG, type Locale } from "@/i18n/config";
import type { Theme } from "./taxonomy";

/** Theme names in the request's language, joined the way that language joins lists. */
export function joinThemes(themes: Theme[], max = 3) {
  const t = serverT();
  return listJoin(themes.slice(0, max).map((x) => t(`themes.${x}`)), t.locale);
}

export function themeName(theme: Theme) {
  return serverT()(`themes.${theme}`);
}

/** Genre display name (key under "genres.") in the request's language. */
export function genreName(slug: string) {
  const t = serverT();
  return t.has(`genres.${slug}`) ? t(`genres.${slug}`) : slug;
}

export function listJoin(items: string[], locale: string = serverT().locale) {
  if (items.length <= 1) return items[0] ?? "";
  return new Intl.ListFormat(LOCALE_TAG[locale as Locale] ?? locale, { style: "long", type: "conjunction" }).format(items);
}
