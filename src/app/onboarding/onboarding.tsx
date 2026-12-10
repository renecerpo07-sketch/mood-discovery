"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip, Cover, Logo, CATEGORY_ICON } from "@/components/layout/primitives";
import { ItemPicker } from "@/components/search/item-picker";
import { MoodPicker } from "@/components/search/mood-picker";
import { RecommendationCard } from "@/components/cards/content-card";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import * as repo from "@/lib/database/repo";
import { api } from "@/hooks/use-api";
import type { Theme } from "@/lib/recommendations/taxonomy";
import { useI18n } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";
import type { MoodId } from "@/lib/recommendations/moods";
import type { Category, ContentItem, Recommendation } from "@/types/content";
import { cn } from "@/lib/utils";

const STEPS = ["welcome", "categories", "favorites", "preferences", "moods", "profile", "first"];

const GENRES: Record<Category, string[]> = {
  music: ["indie", "rock", "pop", "jazz", "soul", "hip hop", "electronic", "folk", "classical", "latin", "r&b", "ambient"],
  movies: ["Drama", "Comedia", "Misterio", "Ciencia ficción", "Romance", "Terror", "Animación", "Documental", "Aventura", "Historia"],
  series: ["Drama", "Crimen", "Comedia", "Sci-Fi & Fantasy", "Misterio", "Documental", "Animación", "War & Politics"],
  books: ["Fiction", "Poetry", "Mystery", "Fantasy", "Science fiction", "History", "Philosophy", "Biography", "Psychology", "Romance"],
};

/** Stored values stay as-is (existing preferences keep matching); only the chip label is translated. */
const GENRE_LABEL_KEY: Record<string, string> = {
  Drama: "drama", Comedia: "comedy", Misterio: "mystery", "Ciencia ficción": "scifi", Romance: "romance", Terror: "horror", Animación: "animation",
  Documental: "documentary", Aventura: "adventure", Historia: "history", Crimen: "crime", "Sci-Fi & Fantasy": "scifiFantasy", "War & Politics": "war",
  Fiction: "fiction", Poetry: "poetry", Mystery: "mystery", Fantasy: "fantasy", "Science fiction": "scifi", History: "history",
  Philosophy: "philosophy", Biography: "biography", Psychology: "psychology",
};

const THEMES: Theme[] = ["melancholy", "nostalgia", "mystery", "romance", "adventure", "calm", "inspiration", "dreamy", "coming-of-age", "society", "philosophy", "joy", "dark", "travel"];

export function Onboarding() {
  const router = useRouter();
  const { t } = useI18n();
  const labels = useLabels();
  const CATEGORY_LABEL = { music: labels.category("music"), movies: labels.category("movies"), series: labels.category("series"), books: labels.category("books") } as Record<Category, string>;
  const stepName = (i: number) => t(`onboarding.steps.${STEPS[i]}`);
  const { user, reload } = useLibrary();
  const [step, setStep] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [favorites, setFavorites] = useState<ContentItem[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [moods, setMoods] = useState<MoodId[]>([]);
  const [saving, setSaving] = useState(false);
  const [recs, setRecs] = useState<Recommendation[] | null>(null);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const cats = categories.length ? categories : (["music", "movies", "series", "books"] as Category[]);

  async function saveProfile() {
    const sb = getBrowserSupabase();
    if (!sb || !user) {
      toast.error(t("onboarding.needSignIn"));
      return false;
    }
    setSaving(true);
    try {
      await repo.savePreferences(sb, { categories, genres, themes });
      await repo.setFavoriteMoods(sb, moods);
      for (const item of favorites) {
        await repo.addFavorite(sb, item, "favorite");
        await repo.rate(sb, item, "love");
      }
      await repo.upsertProfile(sb, { onboarding_completed: true });
      await reload();
      return true;
    } catch (e) {
      toast.error(t("onboarding.saveError"), { description: (e as Error).message });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (step === 5) {
      const ok = await saveProfile();
      if (!ok) return;
      setStep(6);
      api<{ recommendations: Recommendation[] }>("/api/for-you", { cache: "no-store" })
        .then((r) => setRecs(r.recommendations))
        .catch(() => setRecs([]));
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex items-center justify-between px-6 py-6 md:px-12">
        <Logo />
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-soft hover:text-fg">{t("onboarding.skipAll")} <X className="size-4" /></Link>
      </header>
      <div className="px-6 md:px-12">
        <div className="mx-auto flex max-w-3xl gap-1.5" aria-label={t("onboarding.stepOf", { n: step + 1, total: STEPS.length, name: stepName(step) })}>
          {STEPS.map((s, i) => (
            <div key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full bg-fg" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
            </div>
          ))}
        </div>
      </div>

      <main className="flex flex-1 items-start justify-center px-6 py-12 md:px-12 md:py-16">
        <div className="w-full max-w-3xl">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
              <p className="eyebrow mb-3">{t("onboarding.step", { n: step + 1, name: stepName(step) })}</p>

              {step === 0 && (
                <div>
                  <h1 className="font-heading text-4xl font-extrabold tracking-[-0.04em] md:text-6xl">{t("onboarding.hello")}</h1>
                  <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-soft">{t("onboarding.intro")}</p>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{t("onboarding.whatTitle")}</h1>
                  <p className="mt-3 text-sm text-soft">{t("onboarding.whatText")}</p>
                  <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
                    {(["music", "movies", "series", "books"] as Category[]).map((c) => {
                      const Icon = CATEGORY_ICON[c];
                      const on = categories.includes(c);
                      return (
                        <button key={c} type="button" aria-pressed={on} onClick={() => setCategories(toggle(categories, c))} className={cn("flex flex-col items-start gap-6 rounded-2xl border p-5 text-left transition-colors", on ? "border-fg bg-fg text-canvas" : "border-line bg-panel hover:border-subtle")}>
                          <Icon className="size-5" strokeWidth={1.5} />
                          <span className="font-heading text-lg font-bold">{CATEGORY_LABEL[c]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{t("onboarding.loveTitle")}</h1>
                  <p className="mt-3 text-sm text-soft">{t("onboarding.loveText")}</p>
                  <div className="mt-8 max-w-xl">
                    <ItemPicker label={t("onboarding.addFavorite")} value={null} onChange={(i) => i && !favorites.some((f) => f.ref === i.ref) && setFavorites([...favorites, i])} />
                  </div>
                  {favorites.length > 0 && (
                    <ul className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-5">
                      {favorites.map((f) => (
                        <li key={f.ref} className="relative">
                          <Cover src={f.image} alt={f.title} category={f.category} className={f.category === "music" ? "aspect-square" : "aspect-[2/3]"} />
                          <p className="mt-1.5 line-clamp-1 text-xs font-medium">{f.title}</p>
                          <button type="button" aria-label={t("onboarding.removeItem", { title: f.title })} onClick={() => setFavorites(favorites.filter((x) => x.ref !== f.ref))} className="absolute right-1.5 top-1.5 rounded-full bg-panel/90 p-1 text-fg shadow">
                            <X className="size-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-8">
                  <div>
                    <h1 className="font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{t("onboarding.prefsTitle")}</h1>
                    <p className="mt-3 text-sm text-soft">{t("onboarding.prefsText")}</p>
                  </div>
                  {cats.map((c) => (
                    <div key={c}>
                      <p className="eyebrow mb-3">{CATEGORY_LABEL[c]}</p>
                      <div className="flex flex-wrap gap-2">
                        {GENRES[c].map((g) => (
                          <Chip key={c + g} active={genres.includes(g)} onClick={() => setGenres(toggle(genres, g))}>{GENRE_LABEL_KEY[g] ? t(`genres.${GENRE_LABEL_KEY[g]}`) : g}</Chip>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div>
                    <p className="eyebrow mb-3">{t("profile.atmospheres")}</p>
                    <div className="flex flex-wrap gap-2">
                      {THEMES.map((th) => (
                        <Chip key={th} active={themes.includes(th)} onClick={() => setThemes(toggle(themes, th))}>{labels.theme(th)}</Chip>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{t("onboarding.moodsTitle")}</h1>
                  <p className="mt-3 mb-8 text-sm text-soft">{t("onboarding.moodsText")}</p>
                  <MoodPicker multiple value={moods} onChange={(id) => setMoods(toggle(moods, id))} />
                </div>
              )}

              {step === 5 && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{t("onboarding.summaryTitle")}</h1>
                  <dl className="mt-8 divide-y divide-line rounded-2xl border border-line bg-panel px-5">
                    {[
                      [t("onboarding.steps.categories"), labels.list(categories.map((c) => CATEGORY_LABEL[c])) || t("onboarding.allCats")],
                      [t("onboarding.steps.favorites"), labels.list(favorites.map((f) => f.title)) || "—"],
                      [t("profile.genres"), labels.list(genres) || "—"],
                      [t("profile.atmospheres"), labels.list(themes.map((th) => labels.theme(th))) || "—"],
                      [t("onboarding.steps.moods"), labels.list(moods.map((m) => labels.mood(m).name)) || "—"],
                    ].map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[140px_1fr] gap-4 py-3.5 text-sm">
                        <dt className="text-subtle">{k}</dt>
                        <dd className="text-fg">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {!user && <p className="mt-4 text-sm text-destructive">{t("onboarding.signInToSave")}</p>}
                </div>
              )}

              {step === 6 && (
                <div>
                  <h1 className="font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{t("onboarding.firstTitle")}</h1>
                  <p className="mt-3 mb-8 text-sm text-soft">{t("onboarding.firstText")}</p>
                  {recs === null ? (
                    <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />)}</div>
                  ) : recs.length ? (
                    <div className="grid gap-3 md:grid-cols-2">{recs.slice(0, 8).map((r, i) => <RecommendationCard key={r.item.ref} rec={r} index={i} />)}</div>
                  ) : (
                    <p className="text-sm text-soft">{t("onboarding.notEnough")}</p>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-12 flex items-center justify-between border-t border-line pt-6">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || step === 6 || saving}>
              <ArrowLeft /> {t("onboarding.back")}
            </Button>
            {step < 6 ? (
              <div className="flex items-center gap-2">
                {step > 0 && step < 5 && <Button variant="ghost" onClick={() => setStep(step + 1)}>{t("onboarding.skip")}</Button>}
                <Button className="h-11 rounded-full px-6" onClick={next} disabled={saving || (step === 5 && !user)}>
                  {saving ? <Loader2 className="animate-spin" /> : step === 5 ? <Check /> : null}
                  {step === 0 ? t("onboarding.start") : step === 5 ? t("profile.create") : t("onboarding.continue")} {step < 5 && <ArrowRight />}
                </Button>
              </div>
            ) : (
              <Button className="h-11 rounded-full px-6" onClick={() => { router.push("/dashboard"); router.refresh(); }}>
                {t("onboarding.goHome")} <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
