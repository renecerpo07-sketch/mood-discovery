"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { History, Search } from "lucide-react";
import { Rail } from "@/components/carousels/rail";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { Cover, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { TierBadge } from "@/components/cards/content-card";
import { MoodPicker } from "@/components/search/mood-picker";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { useCommandSearch } from "@/components/search/command-search";
import { MOOD_BY_ID, type MoodId } from "@/lib/recommendations/moods";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { listRecommendationHistory, type HistoryRow } from "@/lib/database/repo";
import type { Theme } from "@/lib/recommendations/taxonomy";
import { useT } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";
import { itemHref, type ContentItem, type Recommendation } from "@/types/content";
import type { PhotoDTO } from "@/components/inspiration/photo-card";

export function ForYou() {
  const labels = useLabels();
  const t = useT();
  const { data, error, loading, retry } = useApi<{ themes: Theme[]; items: ContentItem[]; recommendations: Recommendation[]; errors: string[] }>("/api/for-you");
  return (
    <section>
      <SectionHeader
        eyebrow={t("dashboard.forYou")}
        title={data?.themes.length ? t("dashboard.becauseThemes", { list: labels.list(data.themes.slice(0, 2).map(labels.theme)) }) : t("dashboard.toStart")}
      />
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />)}
        </div>
      )}
      {data && data.recommendations.length > 0 && <RecommendationGrid recs={data.recommendations} source="for-you" />}
      {data && !data.recommendations.length && (
        <>
          <p className="mb-6 max-w-xl text-sm text-soft">{t("home.noTaste")}</p>
          <Rail title={t("dashboard.weekTrends")} items={data.items} showCategory />
        </>
      )}
    </section>
  );
}

/** DESCUBRIMIENTO: new creators and less-explored facets of the user's semantic taste. */
export function Discovery() {
  const t = useT();
  const { data, error, loading, retry } = useApi<{ ready: boolean; signals: number; anchor: string[]; explore: string[]; recommendations: Recommendation[]; errors: string[] }>("/api/discovery");
  if (data && !data.ready) {
    return (
      <section>
        <SectionHeader eyebrow={t("sem.discovery.eyebrow")} title={t("sem.discovery.title")} />
        <p className="max-w-xl text-sm text-soft">{t("sem.discovery.needSignals", { n: String(Math.max(0, 3 - data.signals)) })}</p>
      </section>
    );
  }
  return (
    <section>
      <SectionHeader
        eyebrow={t("sem.discovery.eyebrow")}
        title={data?.explore.length ? t("sem.discovery.titleExplore", { list: data.explore.slice(0, 2).map((d) => t(`sem.${d}`)).join(" · ") }) : t("sem.discovery.title")}
      />
      {data && data.anchor.length > 0 && <p className="-mt-2 mb-4 max-w-2xl text-sm text-soft">{t("sem.discovery.lead", { list: data.anchor.map((d) => t(`sem.${d}`)).join(", ") })}</p>}
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />)}
        </div>
      )}
      {data && data.recommendations.length > 0 && <RecommendationGrid recs={data.recommendations} source="for-you" />}
      {data && data.ready && !data.recommendations.length && <p className="text-sm text-soft">{t("sem.discovery.empty")}</p>}
    </section>
  );
}

export function DashboardMoods({ current }: { current: string | null }) {
  const labels = useLabels();
  const t = useT();
  const router = useRouter();
  const mood = current && current in MOOD_BY_ID ? MOOD_BY_ID[current as MoodId] : null;
  return (
    <div className="space-y-4">
      {mood && (
        <p className="text-sm text-soft">
          {t("dashboard.lastMood")} <span className="font-semibold text-fg">{labels.mood(mood.id).name}</span>.{" "}
          <Link href={`/mood?m=${mood.id}`} className="text-lavender underline-offset-4 hover:underline">{t("dashboard.keepExploring")}</Link>
        </p>
      )}
      <MoodPicker compact value={mood ? [mood.id] : []} onChange={(id) => router.push(`/mood?m=${id}`)} />
    </div>
  );
}

export function SearchHero() {
  const t = useT();
  const search = useCommandSearch();
  return (
    <button
      type="button"
      onClick={() => search?.open()}
      data-cursor="button"
      className="glass mt-8 flex h-14 w-full max-w-2xl items-center gap-3 rounded-2xl px-5 text-left text-soft transition hover:border-violet/40 hover:text-fg"
    >
      <Search className="size-5" />
      <span className="flex-1">{t("dashboard.searchHint")}</span>
      <kbd className="hidden rounded-md border border-line px-2 py-0.5 text-xs text-subtle sm:inline">Ctrl K</kbd>
    </button>
  );
}

export function Trending() {
  const t = useT();
  const { data } = useApi<{ items: ContentItem[] }>("/api/radar?section=trending");
  if (!data?.items.length) return null;
  return <Rail eyebrow={t("dashboard.trending")} title={t("dashboard.trendingTitle")} items={data.items.slice(0, 16)} showCategory />;
}

export function RecentDiscoveries() {
  const t = useT();
  const { user } = useLibrary();
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !user) return;
    listRecommendationHistory(sb, 40).then((r) => {
      const seen = new Set<string>();
      setRows(r.filter((x) => (seen.has(x.item_ref) ? false : (seen.add(x.item_ref), true))).slice(0, 12));
    }).catch(() => setRows([]));
  }, [user]);
  if (!rows?.length) return null;
  return (
    <section>
      <SectionHeader eyebrow={t("dashboard.history")} title={t("dashboard.recent")} action={<History className="size-4 text-subtle" />} />
      <div className="scrollbar-none -mx-5 flex gap-4 overflow-x-auto px-5 md:mx-0 md:px-0">
        {rows.map((r) => (
          <Link key={r.id} href={itemHref({ ref: r.item_ref, category: r.category })} className="group w-40 shrink-0">
            <Cover src={r.image_url} alt={r.title} category={r.category} className={r.category === "music" ? "aspect-square" : "aspect-[2/3]"} />
            <p className="mt-2 line-clamp-1 text-sm font-medium text-fg">{r.title}</p>
            {r.tier && <TierBadge tier={r.tier} className="mt-1 h-5 text-[10px]" />}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Time-of-day greeting computed in the visitor's own timezone. */
export function Greeting({ name }: { name: string }) {
  const t = useT();
  const key = useSyncExternalStore(
    () => () => {},
    () => {
      const h = new Date().getHours();
      return h < 6 ? "night" : h < 13 ? "morning" : h < 21 ? "afternoon" : "night";
    },
    () => "hello",
  );
  return <>{t(`home.greet.${key}`, { name })}</>;
}

/** "Because you loved…": similar picks to the most recent favourite (real catalog data via /api/similar). */
export function BecauseYouLoved() {
  const t = useT();
  const { favorites } = useLibrary();
  const last = [...favorites.values()].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const { data } = useApi<{ recommendations: Recommendation[] }>(last ? `/api/similar?ref=${encodeURIComponent(last.item_ref)}` : null);
  if (!last || !data?.recommendations.length) return null;
  return (
    <section>
      <SectionHeader eyebrow={t("home.because")} title={t("home.becauseTitle", { title: last.title })} />
      <RecommendationGrid recs={data.recommendations.slice(0, 10)} source="similar" seedRef={last.item_ref} />
    </section>
  );
}

/** Recently added: newest releases across catalogs. */
export function RecentlyAdded() {
  const t = useT();
  const { data } = useApi<{ items: ContentItem[] }>("/api/radar?section=new");
  if (!data?.items.length) return null;
  return <Rail eyebrow={t("home.recentEyebrow")} title={t("home.recentTitle")} items={data.items.slice(0, 16)} showCategory />;
}

/** Visual inspiration teaser: credited real photos for the current mood (or a curated collection). */
export function HomeInspiration({ mood }: { mood: string | null }) {
  const t = useT();
  const q = mood && mood in MOOD_BY_ID ? `mood=${mood}` : "collection=cinematic-nights";
  const { data } = useApi<{ items: PhotoDTO[] }>(`/api/inspiration?${q}&per=8`);
  const photos = (data?.items ?? []).slice(0, 8);
  return (
    <section>
      <SectionHeader eyebrow={t("nav.inspiration")} title={t("home.inspirationTitle")} action={<Link href="/inspiration" className="text-sm font-semibold text-lavender hover:underline">{t("common.actions.seeAll")}</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {photos.length
          ? photos.map((p) => (
              <a key={p.id} href={p.pageUrl ?? "/inspiration"} target="_blank" rel="noreferrer" className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-line/60">
                {/* eslint-disable-next-line @next/next/no-img-element -- credited Pexels / Openverse photo */}
                <img src={p.thumb} alt={p.alt ?? ""} loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-3 pb-2 pt-6 text-[11px] text-white/85">
                  {t("inspiration.photoBy", { name: p.photographer ?? "—" })} · {p.provider === "pexels" ? "Pexels" : "Openverse"}
                </span>
              </a>
            ))
          : Array.from({ length: 8 }).map((_, i) => <span key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-line/50" />)}
      </div>
    </section>
  );
}
