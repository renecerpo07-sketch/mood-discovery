import { DEFAULT_LOCALE, type Locale } from "./config";
import { mergeDict, type Dict } from "./translate";
import { RESOURCES } from "@/locales";

const cache = new Map<Locale, Dict>();

/** Full dictionary for a locale; any key it lacks falls back to Spanish. */
export function getDict(locale: Locale): Dict {
  let d = cache.get(locale);
  if (!d) {
    d = locale === DEFAULT_LOCALE ? RESOURCES[DEFAULT_LOCALE] : mergeDict(RESOURCES[DEFAULT_LOCALE], RESOURCES[locale]);
    cache.set(locale, d);
  }
  return d;
}
