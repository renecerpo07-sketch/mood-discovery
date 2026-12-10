"use client";

/* eslint-disable @next/next/no-img-element -- catalog covers */
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Flame, Gem, Newspaper, Sparkles, Sun } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { ContentCard, CardSkeleton, RecommendationCard } from "@/components/cards/content-card";
import { useQuickView } from "@/components/cards/quick-view";
import { HorizontalScroller } from "@/components/motion/scroll";
import { Spotlight } from "@/components/motion/interactive";
import { Reveal } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { Aurora } from "@/components/motion/backgrounds";
import { ErrorState } from "@/components/layout/states";
import { EmptyState } from "@/components/layout/primitives";
import { useT } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";
import { MOODS, MOOD_BY_ID, type MoodId } from "@/lib/recommendations/moods";
import { themesFrom } from "@/lib/recommendations/taxonomy";
import { SlidersHorizontal, X } from "lucide-react";
import { useLibrary } from "@/components/providers/library-provider";
import { cn } from "@/lib/utils";
import type { ContentItem, Recommendation } from "@/types/content";

type Section = "trending" | "gems" | "new" | "editorial" | "for-you";

const TABS: { id: Section; icon: typeof Flame }[] = [
  { id: "trending", icon: Flame },
  { id: "gems", icon: Gem },
  { id: "new", icon: Sun },
  { id: "editorial", icon: Newspaper },
  { id: "for-you", icon: Sparkles },
];

interface Filters { category: string; genre: string; mood: string; decade: string; popularity: string; year: string }
const NO_FILTERS: Filters = { category: "", genre: "", mood: "", decade: "", popularity: "", year: "" };

/** Client-side filters over the radar's live results (category, genre, mood, decade, popularity, release year). */
function applyFilters(items: ContentItem[], f: Filters) {
  const now = new Date().getFullYear();
  return items.filter((i) => {
    if (f.category && i.category !== f.category) return false;
    if (f.genre && !i.genres.some((g) => g.toLowerCase() === f.genre.toLowerCase())) return false;
    if (f.mood) {
      const want = MOOD_BY_ID[f.mood as MoodId]?.themes ?? [];
      const has = themesFrom([...i.genres, ...i.keywords]);
      if (!want.some((t) => has.has(t))) return false;
    }
    if (f.decade && (!i.year || Math.floor(i.year / 10) * 10 !== Number(f.decade))) return false;
    if (f.year === "this" && i.year !== now) return false;
    if (f.year === "recent" && (!i.year || i.year < now - 2)) return false;
    if (f.year === "classic" && (!i.year || i.year > now - 25)) return false;
    if (f.popularity) {
      const votes = i.ratingCount ?? 0;
      if (f.popularity === "popular" && votes < 1000) return false;
      if (f.popularity === "niche" && votes >= 1000) return false;
      if (f.popularity === "top" && (i.rating ?? 0) < 7.5) return false;
    }
    return true;
  });
}

function FilterBar({ items, value, onChange }: { items: ContentItem[]; value: Filters; onChange: (f: Filters) => void }) {
  const t = useT();
  const labels = useLabels();
  const genres = useMemo(() => {
    const c = new Map<string, number>();
    items.forEach((i) => i.genres.forEach((g) => c.set(g, (c.get(g) ?? 0) + 1)));
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([g]) => g);
  }, [items]);
  const decades = useMemo(() => [...new Set(items.map((i) => (i.year ? Math.floor(i.year / 10) * 10 : null)).filter((d): d is number => d != null))].sort((a, b) => b - a), [items]);
  const active = Object.values(value).some(Boolean);
  const sel = "h-9 rounded-full border border-line bg-panel px-3 text-sm text-fg outline-none focus-visible:ring-2 focus-visible:ring-violet";
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2" role="group" aria-label={t("radarx.filters")}>
      <SlidersHorizontal className="mr-1 size-4 text-subtle" aria-hidden />
      <select className={sel} value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })} aria-label={t("radarx.f.category")}>
        <option value="">{t("radarx.f.category")}</option>
        {(["music", "movies", "series", "books"] as const).map((c) => <option key={c} value={c}>{labels.category(c)}</option>)}
      </select>
      <select className={sel} value={value.genre} onChange={(e) => onChange({ ...value, genre: e.target.value })} aria-label={t("radarx.f.genre")}>
        <option value="">{t("radarx.f.genre")}</option>
        {genres.map((g) => <option key={g} value={g}>{g}</option>)}
      </select>
      <select className={sel} value={value.mood} onChange={(e) => onChange({ ...value, mood: e.target.value })} aria-label={t("radarx.f.mood")}>
        <option value="">{t("radarx.f.mood")}</option>
        {MOODS.slice(0, 14).map((m) => <option key={m.id} value={m.id}>{labels.mood(m.id).name}</option>)}
      </select>
      <select className={sel} value={value.decade} onChange={(e) => onChange({ ...value, decade: e.target.value })} aria-label={t("radarx.f.decade")}>
        <option value="">{t("radarx.f.decade")}</option>
        {decades.map((d) => <option key={d} value={d}>{t("radarx.decade", { decade: d })}</option>)}
      </select>
      <select className={sel} value={value.popularity} onChange={(e) => onChange({ ...value, popularity: e.target.value })} aria-label={t("radarx.f.popularity")}>
        <option value="">{t("radarx.f.popularity")}</option>
        {["popular", "niche", "top"].map((p) => <option key={p} value={p}>{t(`radarx.pop.${p}`)}</option>)}
      </select>
      <select className={sel} value={value.year} onChange={(e) => onChange({ ...value, year: e.target.value })} aria-label={t("radarx.f.year")}>
        <option value="">{t("radarx.f.year")}</option>
        {["this", "recent", "classic"].map((p) => <option key={p} value={p}>{t(`radarx.year.${p}`)}</option>)}
      </select>
      {active && (
        <button type="button" onClick={() => onChange(NO_FILTERS)} className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm text-soft hover:text-fg">
          <X className="size-3.5" /> {t("radarx.clear")}
        </button>
      )}
    </div>
  );
}

export function DiscoveryRadar() {
  const [tab, setTab] = useState<Section>("trending");
  const tr = useT();
  return (
    <div className="space-y-12">
      <header className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 md:px-14">
        <Aurora intensity={0.35} />
        <RadarRings />
        <div className="relative max-w-2xl">
          <Reveal kind="fade" className="eyebrow !text-lavender">{tr("nav.radar")}</Reveal>
          <TextReveal key={tr.locale} as="h1" inView={false} text={tr("radarx.title")} gradientWords={[tr("radarx.titleAccent")]} className="mt-4 font-display text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] text-fg md:text-7xl" />
          <p className="mt-5 text-lg text-soft">{tr(`radarx.tabs.${tab}.lead`)}</p>
        </div>
      </header>

      <div role="tablist" aria-label={tr("radarx.sections")} className="scrollbar-none sticky top-16 z-20 -mx-5 flex gap-2 overflow-x-auto bg-canvas/80 px-5 py-3 backdrop-blur-xl md:mx-0 md:rounded-full md:border md:border-line md:px-2 md:py-2">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={cn("relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors", tab === x.id ? "text-on-tone" : "text-soft hover:text-fg")}
          >
            {tab === x.id && <motion.span layoutId="radar-tab" className="absolute inset-0 rounded-full bg-mood-gradient" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <x.icon className="relative size-4" />
            <span className="relative">{tr(`radarx.tabs.${x.id}.label`)}</span>
          </button>
        ))}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        {tab === "editorial" ? <Editorial /> : tab === "for-you" ? <ForYouGrid /> : <Gallery section={tab} />}
      </motion.div>
    </div>
  );
}

function RadarRings() {
  return (
    <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 hidden size-[460px] -translate-y-1/2 md:block">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="absolute rounded-full border border-veil-10" style={{ inset: `${i * 14}%` }} />
      ))}
      <motion.span
        className="absolute inset-0 rounded-full"
        style={{ background: "conic-gradient(from 0deg, color-mix(in srgb, var(--tone-2) 35%, transparent), transparent 18%, transparent)" }}
        animate={{ rotate: 360 }}
        transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
      />
      {[
        [30, 22],
        [64, 40],
        [44, 70],
        [78, 66],
      ].map(([x, y], i) => (
        <motion.span key={i} className="absolute size-2 rounded-full bg-pink" style={{ left: `${x}%`, top: `${y}%` }} animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.4, 0.8] }} transition={{ duration: 2.4, delay: i * 0.6, repeat: Infinity }} />
      ))}
    </div>
  );
}

/** Interactive gallery: a large featured tile + a masonry-like grid of cards. */
function Gallery({ section }: { section: "trending" | "gems" | "new" }) {
  const { data, error, loading, retry } = useApi<{ items: ContentItem[]; errors: string[] }>(`/api/radar?section=${section}`);
  const qv = useQuickView();
  const t = useT();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const all = data?.items ?? [];
  const filtered = useMemo(() => applyFilters(all, filters), [all, filters]);
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (loading || !data)
    return (
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 12 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  const [lead, ...rest] = filtered;
  if (!all.length) return <ErrorState message={t("radarx.none")} onRetry={retry} />;
  if (!lead)
    return (
      <>
        <FilterBar items={all} value={filters} onChange={setFilters} />
        <EmptyState icon={SlidersHorizontal} title={t("radarx.noMatch")} text={t("radarx.noMatchText")} />
      </>
    );
  return (
    <>
    <FilterBar items={all} value={filters} onChange={setFilters} />
    <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 xl:grid-cols-5">
      <Spotlight className="gradient-border col-span-2 overflow-hidden rounded-[28px] bg-panel sm:row-span-2">
        <button type="button" onClick={() => qv?.open(lead)} data-cursor="card" data-cursor-label="VIEW DETAILS" className="group relative flex h-full min-h-[420px] w-full flex-col justify-end overflow-hidden p-6 text-left">
          {lead.image && <img src={lead.backdrop ?? lead.image} alt="" className="absolute inset-0 size-full object-cover transition duration-[1.2s] ease-out group-hover:scale-105" referrerPolicy="no-referrer" />}
          <span className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/40 to-transparent" />
          <span className="relative">
            <span className="eyebrow !text-lavender">{t("radarx.first")}</span>
            <span className="mt-2 block font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] text-fg">{lead.title}</span>
            {lead.subtitle && <span className="mt-1 block text-soft">{lead.subtitle}</span>}
          </span>
        </button>
      </Spotlight>
      {rest.map((item, i) => (
        <ContentCard key={item.ref} item={item} index={i} showCategory />
      ))}
    </div>
    </>
  );
}

function Editorial() {
  const t = useT();
  const { data, error, loading, retry } = useApi<{ collections: { id: string; title: string; line: string; items: ContentItem[] }[] }>("/api/radar?section=editorial");
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (loading || !data) return <div className="h-80 animate-pulse rounded-[28px] bg-panel" />;
  return (
    <div className="space-y-20">
      {data.collections.map((c, k) => (
        <section key={c.id}>
          <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow !text-lavender">{t("radarx.editorial", { n: k + 1 })}</p>
              <TextReveal key={t.locale} as="h2" text={t(`radar.editorial.${c.id}.title`)} className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-5xl" />
            </div>
            <p className="max-w-sm text-soft">{t(`radar.editorial.${c.id}.line`)}</p>
          </div>
          {c.items.length ? (
            <HorizontalScroller label={t(`radar.editorial.${c.id}.title`)} itemClassName="w-[160px] md:w-[200px]">
              {c.items.map((item, i) => (
                <ContentCard key={item.ref} item={item} index={i} showCategory />
              ))}
            </HorizontalScroller>
          ) : (
            <p className="text-sm text-soft">{t("radarx.preparing")}</p>
          )}
        </section>
      ))}
    </div>
  );
}

function ForYouGrid() {
  const { user } = useLibrary();
  const t = useT();
  const { data, error, loading, retry } = useApi<{ recommendations: Recommendation[]; items: ContentItem[] }>("/api/for-you");
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (loading || !data) return <div className="h-80 animate-pulse rounded-[28px] bg-panel" />;
  if (!data.recommendations.length)
    return (
      <div className="space-y-8">
        <p className="max-w-xl text-soft">{user ? t("radarx.forYouUser") : t("radarx.forYouGuest")} {t("radarx.meanwhile")}</p>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 xl:grid-cols-5">
          {data.items.map((item, i) => (
            <ContentCard key={item.ref} item={item} index={i} showCategory />
          ))}
        </div>
      </div>
    );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.recommendations.map((r, i) => (
        <RecommendationCard key={r.item.ref} rec={r} index={i} />
      ))}
    </div>
  );
}
