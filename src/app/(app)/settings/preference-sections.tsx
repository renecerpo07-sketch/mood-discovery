"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Download, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { useI18n } from "@/i18n/client";
import { LOCALE_NAME, LOCALES } from "@/i18n/config";
import { useAppearance } from "@/components/providers/preferences";
import { Chip } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { AESTHETICS, INSPIRATION_COLLECTIONS, PHOTO_COLORS } from "@/lib/inspiration";
import * as repo from "@/lib/database/repo";
import { cn } from "@/lib/utils";
import { Section } from "./account-sections";

/** Theme + interface language. Available to visitors too (stored on the device; synced when signed in). */
export function AppearanceSection() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useAppearance();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const options = [
    { v: "light", icon: Sun },
    { v: "dark", icon: Moon },
    { v: "system", icon: Monitor },
  ] as const;
  return (
    <>
      <Section title={t("settings.appearance.title")} text={t("settings.appearance.text")}>
        <div className="grid max-w-lg grid-cols-3 gap-3" role="radiogroup" aria-label={t("common.theme.label")}>
          {options.map(({ v, icon: Icon }) => {
            const active = mounted && theme === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(v)}
                className={cn("flex flex-col items-center gap-2 rounded-2xl border p-4 text-sm transition", active ? "border-violet bg-tone-soft text-fg" : "border-line bg-panel text-soft hover:text-fg")}
              >
                <span className={cn("grid h-14 w-full place-items-center rounded-xl border border-line", v === "light" ? "bg-[#fafafa] text-[#171717]" : v === "dark" ? "bg-[#111113] text-[#f5f5f5]" : "bg-[linear-gradient(110deg,#fafafa_50%,#111113_50%)] text-[#737373]")}>
                  <Icon className="size-5" />
                </span>
                {t(`common.theme.${v}`)}
              </button>
            );
          })}
        </div>
      </Section>
      <Section title={t("settings.language.title")} text={t("settings.language.text")}>
        <div className="grid max-w-lg grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("common.language.label")}>
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={locale === l}
              lang={l}
              onClick={() => setLocale(l)}
              className={cn("flex h-11 items-center justify-between rounded-xl border px-4 text-sm transition", locale === l ? "border-violet bg-tone-soft text-fg" : "border-line bg-panel text-soft hover:text-fg")}
            >
              {LOCALE_NAME[l]}
              {locale === l && <Check className="size-4 text-lavender" />}
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

/** Favourite colours, photography aesthetics and inspiration categories (saved in user_preferences.visual). */
export function VisualSection({ sb }: { sb: SupabaseClient }) {
  const { t } = useI18n();
  const [prefs, setPrefs] = useState<repo.VisualPrefs>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    repo.getVisualPrefs(sb).then(setPrefs).catch(() => {}).finally(() => setReady(true));
  }, [sb]);
  const toggle = async (key: keyof repo.VisualPrefs, id: string) => {
    const cur = prefs[key] ?? [];
    const next = { ...prefs, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-8) };
    setPrefs(next);
    try {
      await repo.saveVisualPrefs(sb, next);
    } catch {
      toast.error(t("settings.saveError"));
    }
  };
  return (
    <Section title={t("settings.visual.title")} text={t("settings.visual.text")}>
      <fieldset disabled={!ready} className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-medium text-fg">{t("settings.visual.colors")}</p>
          <div className="flex flex-wrap gap-2">
            {PHOTO_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={prefs.colors?.includes(c.id) ?? false}
                aria-label={t(`inspiration.colors.${c.id}`)}
                title={t(`inspiration.colors.${c.id}`)}
                onClick={() => toggle("colors", c.id)}
                className={cn("size-8 rounded-full border border-line transition hover:scale-110", prefs.colors?.includes(c.id) && "ring-2 ring-violet ring-offset-2 ring-offset-canvas")}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-fg">{t("settings.visual.aesthetics")}</p>
          <div className="flex flex-wrap gap-2">
            {AESTHETICS.map((a) => (
              <Chip key={a.id} active={prefs.aesthetics?.includes(a.id)} onClick={() => toggle("aesthetics", a.id)}>{t(`inspiration.aesthetics.${a.id}`)}</Chip>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-fg">{t("settings.visual.categories")}</p>
          <div className="flex flex-wrap gap-2">
            {INSPIRATION_COLLECTIONS.map((c) => (
              <Chip key={c.id} active={prefs.categories?.includes(c.id)} onClick={() => toggle("categories", c.id)}>{t(`inspiration.collections.${c.id}.name`)}</Chip>
            ))}
          </div>
        </div>
      </fieldset>
    </Section>
  );
}

/** Personalisation switch + a copy of everything MOOD stores about the user. */
export function PrivacySection({ sb, user, personalize, onPersonalize }: { sb: SupabaseClient; user: User; personalize: boolean; onPersonalize: (v: boolean) => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const exportData = async () => {
    setBusy(true);
    try {
      const tables = ["profiles", "user_preferences", "user_discovery_settings", "favorite_items", "ratings", "collections", "collection_items", "search_history", "recommendation_history", "mood_history", "saved_images", "recommendation_feedback"];
      const out: Record<string, unknown> = { exported_at: new Date().toISOString(), user: { id: user.id, email: user.email } };
      for (const table of tables) {
        const { data, error } = await sb.from(table).select("*");
        out[table] = error ? { error: error.message } : data;
      }
      const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "mood-data.json";
      a.click();
      URL.revokeObjectURL(a.href);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title={t("settings.privacy.title")} text={t("settings.privacy.text")}>
      <label className="flex items-start gap-3 text-sm text-fg">
        <input type="checkbox" className="mt-0.5 size-4 accent-violet" checked={personalize} onChange={(e) => onPersonalize(e.target.checked)} />
        <span>
          {t("settings.privacy.personalize")}
          <span className="mt-0.5 block text-xs text-subtle">{t("settings.privacy.personalizeHint")}</span>
        </span>
      </label>
      <p className="text-xs leading-relaxed text-subtle">{t("settings.privacy.sensitive")}</p>
      <Button variant="outline" className="rounded-full bg-panel" onClick={exportData} disabled={busy}>
        <Download /> {t("settings.privacy.export")}
      </Button>
    </Section>
  );
}
