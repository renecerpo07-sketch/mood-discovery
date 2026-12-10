"use client";

import { createContext, useCallback, useContext, useMemo, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, LOCALE_TAG, type Locale } from "./config";
import { createT, formatDate, formatNumber, type Dict, type TFunction } from "./translate";

interface Ctx {
  locale: Locale;
  t: TFunction;
  setLocale: (l: Locale) => void;
  pending: boolean;
  date: (d: Date | string, o?: Intl.DateTimeFormatOptions) => string;
  number: (n: number, o?: Intl.NumberFormatOptions) => string;
}

const I18nContext = createContext<Ctx | null>(null);
/** Listeners notified after a language change (the account sync saves it to the profile). */
const listeners = new Set<(l: Locale) => void>();
export function onLocaleChange(fn: (l: Locale) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export function writeLocaleCookie(l: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

/** The server passes only the active language's dictionary (with Spanish fallback already merged). */
export function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const t = useMemo(() => createT(dict, locale), [dict, locale]);
  const setLocale = useCallback(
    (l: Locale) => {
      if (l === locale) return;
      writeLocaleCookie(l);
      document.documentElement.lang = LOCALE_TAG[l];
      listeners.forEach((fn) => fn(l));
      start(() => router.refresh());
    },
    [locale, router],
  );
  const value = useMemo<Ctx>(
    () => ({ locale, t, setLocale, pending, date: (d, o) => formatDate(locale, d, o), number: (n, o) => formatNumber(locale, n, o) }),
    [locale, t, setLocale, pending],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const c = useContext(I18nContext);
  if (!c) throw new Error("useI18n outside I18nProvider");
  return c;
}

export function useT() {
  return useI18n().t;
}

/** Appends ?lang= to our API URLs so localized responses are cached per language. */
export function withLang(url: string, locale: Locale) {
  if (!url.startsWith("/api/")) return url;
  return url + (url.includes("?") ? "&" : "?") + `lang=${locale}`;
}
