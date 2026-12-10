"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider, useTheme } from "next-themes";
import { Check, Languages, Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isLocale, LOCALE_NAME, LOCALES, type Theme } from "@/i18n/config";
import { onLocaleChange, useI18n } from "@/i18n/client";
import { sectionFor } from "@/lib/sections";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

const themeListeners = new Set<(t: Theme) => void>();

export function MoodThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="mood-theme" disableTransitionOnChange={false}>
      {children}
    </ThemeProvider>
  );
}

/** Theme setter with a short cross-fade (skipped for reduced motion) that also notifies the account sync. */
export function useAppearance() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const set = useCallback(
    (t: Theme, opts: { silent?: boolean } = {}) => {
      const root = document.documentElement;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        root.classList.add("theme-transition");
        window.setTimeout(() => root.classList.remove("theme-transition"), 400);
      }
      setTheme(t);
      if (!opts.silent) themeListeners.forEach((fn) => fn(t));
    },
    [setTheme],
  );
  return { theme: (theme ?? "system") as Theme, resolved: resolvedTheme as "light" | "dark" | undefined, setTheme: set };
}

const THEME_ICON = { light: Sun, dark: Moon, system: Monitor } as const;

export function ThemeMenu({ className }: { className?: string }) {
  const { t } = useI18n();
  const { theme, resolved, setTheme } = useAppearance();
  // The resolved theme is only known in the browser: render a neutral icon until hydrated.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const Icon = !mounted ? Monitor : resolved === "light" ? Sun : Moon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn("grid size-10 place-items-center rounded-full border border-line text-soft outline-none transition hover:border-violet hover:text-fg focus-visible:ring-2 focus-visible:ring-violet", className)}
        aria-label={t("common.theme.label")}
      >
        <Icon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 border-line bg-surface">
        {(["light", "dark", "system"] as const).map((v) => {
          const I = THEME_ICON[v];
          return (
            <DropdownMenuItem key={v} onClick={() => setTheme(v)} aria-checked={theme === v} role="menuitemradio">
              <I /> <span className="flex-1">{t(`common.theme.${v}`)}</span> {mounted && theme === v && <Check className="text-lavender" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LanguageMenu({ className, compact }: { className?: string; compact?: boolean }) {
  const { t, locale, setLocale, pending } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-full border border-line px-3 text-sm text-soft outline-none transition hover:border-violet hover:text-fg focus-visible:ring-2 focus-visible:ring-violet",
          pending && "opacity-60",
          className,
        )}
        aria-label={t("common.language.label")}
      >
        <Languages className="size-4" />
        {!compact && <span className="font-medium">{LOCALE_NAME[locale]}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 border-line bg-surface">
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l} onClick={() => setLocale(l)} role="menuitemradio" aria-checked={locale === l} lang={l}>
            <span className="flex-1">{LOCALE_NAME[l]}</span>
            {locale === l && <Check className="text-lavender" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------------------------------------------ */
/* Section accent                                                      */
/* ------------------------------------------------------------------ */

/** Keeps <html data-section> in step with client navigation (the proxy sets it for the first render). */
export function SectionAccent() {
  const pathname = usePathname();
  useEffect(() => {
    document.documentElement.dataset.section = sectionFor(pathname);
  }, [pathname]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Account sync: theme + language follow the user across devices       */
/* ------------------------------------------------------------------ */

export function PreferencesSync() {
  const { user } = useLibrary();
  const { locale, setLocale } = useI18n();
  const { setTheme } = useAppearance();
  const loadedFor = useRef<string | null>(null);
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  // On sign-in: apply the preferences stored in the profile (without writing them back).
  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !user || loadedFor.current === user.id) return;
    loadedFor.current = user.id;
    sb.from("profiles")
      .select("theme, locale")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) return; // columns missing until the migration runs: keep local prefs
        const p = data as { theme: Theme | null; locale: string | null };
        if (p.theme) setTheme(p.theme, { silent: true });
        if (isLocale(p.locale) && p.locale !== localeRef.current) setLocale(p.locale);
        else if (!p.locale) sb.from("profiles").update({ locale: localeRef.current }).eq("id", user.id).then(() => {});
      });
  }, [user, setLocale, setTheme]);

  // On change: persist to the profile when signed in.
  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !user) return;
    const save = (patch: Record<string, string>) => void sb.from("profiles").update(patch).eq("id", user.id).then(() => {});
    const offLocale = onLocaleChange((l) => save({ locale: l }));
    const onTheme = (t: Theme) => save({ theme: t });
    themeListeners.add(onTheme);
    return () => {
      offLocale();
      themeListeners.delete(onTheme);
    };
  }, [user]);

  return null;
}
