"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { ConnectedAccounts, DeleteAccount, EmailChange, PasswordChange, ProfileEditor, Section, SignOutButton } from "./account-sections";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Chip, GridSkeleton } from "@/components/layout/primitives";
import { ConfirmDialog } from "@/components/modals/collection-form";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import * as repo from "@/lib/database/repo";
import { useI18n } from "@/i18n/client";
import { AppearanceSection, PrivacySection, VisualSection } from "./preference-sections";

export const AI_KEY_STORAGE = "mood.ai.key";

const LANGS = ["es", "en", "fr", "it", "pt", "de", "ja", "ko", "zh", "ru"];

export function SettingsForm() {
  const { ready, user } = useLibrary();
  const { t, locale } = useI18n();
  const langName = (code: string) => new Intl.DisplayNames([locale === "zh" ? "zh-CN" : locale], { type: "language" }).of(code) ?? code;
  const sb = getBrowserSupabase();
  const [profile, setProfile] = useState<repo.ProfileRow | null>(null);
  const [settings, setSettings] = useState<repo.DiscoverySettingsRow>({ content_languages: ["es"], region: "ES", serendipity: 0.15, hide_disliked: true, save_search_history: true, personalize: true });
  const [aiKey, setAiKey] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(AI_KEY_STORAGE) ?? ""));
  const [loaded, setLoaded] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!sb || !user) return;
    Promise.all([repo.getProfile(sb), repo.getDiscoverySettings(sb)])
      .then(([p, s]) => {
        setProfile(p);
        if (s) setSettings({ ...s, serendipity: Number(s.serendipity) });
      })
      .catch((e) => toast.error(t("settings.loadError"), { description: e.message }))
      .finally(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb, user]);

  if (!ready || (user && !loaded)) return <GridSkeleton count={3} />;
  if (!user || !sb)
    return (
      <div className="max-w-4xl">
        <AppearanceSection />
        <p className="pt-8 text-sm text-soft">{t("settings.signIn")}</p>
      </div>
    );

  async function saveSettings(patch: Partial<repo.DiscoverySettingsRow>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      await repo.saveDiscoverySettings(sb!, patch);
      toast.success(t("settings.saved"));
    } catch (err) {
      toast.error(t("settings.saveError"), { description: (err as Error).message });
    }
  }

  return (
    <div className="max-w-4xl">
      <AppearanceSection />

      <Section title={t("settings.profile.title")} text={t("settings.profile.text")}>
        <ProfileEditor sb={sb} user={user} profile={profile} onSaved={() => repo.getProfile(sb).then(setProfile).catch(() => {})} />
      </Section>

      <Section title={t("settings.account.title")} text={t("settings.account.text")}>
        <EmailChange sb={sb} user={user} />
        <PasswordChange sb={sb} user={user} />
      </Section>

      <Section title={t("settings.connected.title")} text={t("settings.connected.text")}>
        <ConnectedAccounts sb={sb} user={user} />
      </Section>

      <Section title={t("settings.discovery.title")} text={t("settings.discovery.text")}>
        <div>
          <p className="mb-2 text-sm font-medium text-fg">{t("settings.discovery.contentLanguages")}</p>
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l) => {
              const on = settings.content_languages.includes(l);
              return (
                <Chip key={l} active={on} onClick={() => saveSettings({ content_languages: on ? settings.content_languages.filter((x) => x !== l) : [...settings.content_languages, l] })}>
                  {langName(l)}
                </Chip>
              );
            })}
          </div>
        </div>
        <div>
          <Label htmlFor="serendipity" className="mb-2 block">{t("settings.discovery.surprise", { value: Math.round(settings.serendipity * 200) })}</Label>
          <input
            id="serendipity"
            type="range"
            min={0}
            max={0.5}
            step={0.05}
            value={settings.serendipity}
            onChange={(e) => setSettings({ ...settings, serendipity: Number(e.target.value) })}
            onPointerUp={() => saveSettings({ serendipity: settings.serendipity })}
            onKeyUp={() => saveSettings({ serendipity: settings.serendipity })}
            className="w-full max-w-sm accent-violet"
          />
          <p className="mt-1 text-xs text-subtle">{t("settings.discovery.surpriseHint")}</p>
        </div>
        <label className="flex items-center gap-3 text-sm text-fg">
          <input type="checkbox" className="size-4 accent-violet" checked={settings.hide_disliked} onChange={(e) => saveSettings({ hide_disliked: e.target.checked })} />
          {t("settings.discovery.hideDisliked")}
        </label>
        <label className="flex items-center gap-3 text-sm text-fg">
          <input type="checkbox" className="size-4 accent-violet" checked={settings.save_search_history} onChange={(e) => saveSettings({ save_search_history: e.target.checked })} />
          {t("settings.discovery.saveHistory")}
        </label>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" className="rounded-full bg-panel" nativeButton={false} render={<Link href="/onboarding" />}>
            <RotateCcw /> {t("settings.discovery.onboarding")}
          </Button>
          <Button variant="outline" className="rounded-full bg-panel" onClick={() => setConfirmClear(true)}>
            <Trash2 /> {t("settings.discovery.clearHistory")}
          </Button>
        </div>
      </Section>

      <VisualSection sb={sb} />

      <PrivacySection sb={sb} user={user} personalize={settings.personalize ?? true} onPersonalize={(v) => saveSettings({ personalize: v })} />

      <Section title={t("settings.ai.title")} text={t("settings.ai.text")}>
        <div className="flex max-w-md gap-2">
          <Input type="password" autoComplete="off" value={aiKey} onChange={(e) => setAiKey(e.target.value)} placeholder="sk-ant-…" aria-label={t("settings.ai.key")} />
          <Button
            onClick={() => {
              if (aiKey.trim()) localStorage.setItem(AI_KEY_STORAGE, aiKey.trim());
              else localStorage.removeItem(AI_KEY_STORAGE);
              toast.success(aiKey.trim() ? t("settings.ai.saved") : t("settings.ai.removed"));
            }}
          >
            {t("common.actions.save")}
          </Button>
        </div>
      </Section>

      <Section title={t("settings.session.title")} text={t("settings.session.text")}>
        <div className="flex flex-wrap gap-3">
          <SignOutButton />
          <DeleteAccount sb={sb} />
        </div>
      </Section>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t("settings.clear.title")}
        text={t("settings.clear.text")}
        confirm={t("settings.clear.confirm")}
        onConfirm={async () => {
          try {
            await repo.clearSearches(sb);
            toast(t("settings.clear.done"));
          } catch (e) {
            toast.error(t("settings.clear.error"), { description: (e as Error).message });
          }
        }}
      />
    </div>
  );
}
