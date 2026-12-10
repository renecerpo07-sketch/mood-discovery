/** Supported interface languages. Content titles stay in their original language. */
export const LOCALES = ["es", "en", "zh", "ja", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_COOKIE = "mood-locale";

/** Native names: the selector never relies on flags. */
export const LOCALE_NAME: Record<Locale, string> = { es: "Español", en: "English", zh: "中文", ja: "日本語", ru: "Русский" };
/** BCP 47 tags for <html lang> and Intl formatting. */
export const LOCALE_TAG: Record<Locale, string> = { es: "es", en: "en", zh: "zh-CN", ja: "ja", ru: "ru" };
/** TMDB `language` parameter per interface language. */
export const TMDB_LANGUAGE: Record<Locale, string> = { es: "es-ES", en: "en-US", zh: "zh-CN", ja: "ja-JP", ru: "ru-RU" };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** Best supported language from an Accept-Language header; Spanish when nothing matches. */
export function negotiate(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { base: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { base } of ranked) if (isLocale(base)) return base;
  return DEFAULT_LOCALE;
}

export type Theme = "light" | "dark" | "system";
export const THEMES: Theme[] = ["light", "dark", "system"];
