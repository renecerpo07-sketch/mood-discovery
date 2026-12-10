import "server-only";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, negotiate, type Locale } from "./config";
import { getDict } from "./dictionaries";
import { createT } from "./translate";

/** Interface language for this request: cookie → proxy-negotiated header → Accept-Language → Spanish. */
export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  const h = await headers();
  const fromProxy = h.get("x-mood-locale");
  if (isLocale(fromProxy)) return fromProxy;
  return negotiate(h.get("accept-language")) ?? DEFAULT_LOCALE;
}

export async function getT() {
  const locale = await getLocale();
  return createT(getDict(locale), locale);
}

/** Localized <title>/description for a page: `export const generateMetadata = () => pageMeta("nav.music")`. */
export async function pageMeta(titleKey: string, descriptionKey?: string) {
  const t = await getT();
  return { title: t(titleKey), ...(descriptionKey ? { description: t(descriptionKey) } : {}) };
}
