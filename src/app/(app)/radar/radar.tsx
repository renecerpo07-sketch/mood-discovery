"use client";

/* eslint-disable @next/next/no-img-element -- catalog covers */
import { useState } from "react";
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
import { ErrorState } from "@/components/layout/primitives";
import { useLibrary } from "@/components/providers/library-provider";
import { cn } from "@/lib/utils";
import type { ContentItem, Recommendation } from "@/types/content";

type Section = "trending" | "gems" | "new" | "editorial" | "for-you";

const TABS: { id: Section; label: string; icon: typeof Flame; lead: string }[] = [
  { id: "trending", label: "Tendencias", icon: Flame, lead: "Lo que más se ve, se escucha y se lee esta semana." },
  { id: "gems", label: "Joyas ocultas", icon: Gem, lead: "Muy bien valoradas, lejos de lo más sonado." },
  { id: "new", label: "Novedades", icon: Sun, lead: "Estrenos y lanzamientos recientes." },
  { id: "editorial", label: "Editorial", icon: Newspaper, lead: "Colecciones con una idea detrás." },
  { id: "for-you", label: "Para ti", icon: Sparkles, lead: "Ajustado a lo que guardas y valoras." },
];

export function DiscoveryRadar() {
  const [tab, setTab] = useState<Section>("trending");
  const t = TABS.find((x) => x.id === tab)!;
  return (
    <div className="space-y-12">
      <header className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 md:px-14">
        <Aurora intensity={0.35} />
        <RadarRings />
        <div className="relative max-w-2xl">
          <Reveal kind="fade" className="eyebrow !text-lavender">Discovery Radar</Reveal>
          <TextReveal as="h1" inView={false} text="What's moving right now." gradientWords={["moving"]} className="mt-4 font-display text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] text-fg md:text-7xl" />
          <p className="mt-5 text-lg text-soft">{t.lead}</p>
        </div>
      </header>

      <div role="tablist" aria-label="Secciones del radar" className="scrollbar-none sticky top-16 z-20 -mx-5 flex gap-2 overflow-x-auto bg-canvas/80 px-5 py-3 backdrop-blur-xl md:mx-0 md:rounded-full md:border md:border-line md:px-2 md:py-2">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={cn("relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors", tab === x.id ? "text-canvas" : "text-soft hover:text-fg")}
          >
            {tab === x.id && <motion.span layoutId="radar-tab" className="absolute inset-0 rounded-full bg-mood-gradient" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <x.icon className="relative size-4" />
            <span className="relative">{x.label}</span>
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
        <span key={i} className="absolute rounded-full border border-white/[0.07]" style={{ inset: `${i * 14}%` }} />
      ))}
      <motion.span
        className="absolute inset-0 rounded-full"
        style={{ background: "conic-gradient(from 0deg, rgba(240,171,252,0.35), transparent 18%, transparent)" }}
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
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (loading || !data)
    return (
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 12 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  const [lead, ...rest] = data.items;
  if (!lead) return <ErrorState message="No hay resultados en esta sección ahora mismo." onRetry={retry} />;
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 xl:grid-cols-5">
      <Spotlight className="gradient-border col-span-2 overflow-hidden rounded-[28px] bg-panel sm:row-span-2">
        <button type="button" onClick={() => qv?.open(lead)} data-cursor="card" data-cursor-label="VIEW DETAILS" className="group relative flex h-full min-h-[420px] w-full flex-col justify-end overflow-hidden p-6 text-left">
          {lead.image && <img src={lead.backdrop ?? lead.image} alt="" className="absolute inset-0 size-full object-cover transition duration-[1.2s] ease-out group-hover:scale-105" referrerPolicy="no-referrer" />}
          <span className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/40 to-transparent" />
          <span className="relative">
            <span className="eyebrow !text-lavender">N.º 1 del radar</span>
            <span className="mt-2 block font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] text-fg">{lead.title}</span>
            {lead.subtitle && <span className="mt-1 block text-soft">{lead.subtitle}</span>}
          </span>
        </button>
      </Spotlight>
      {rest.map((item, i) => (
        <ContentCard key={item.ref} item={item} index={i} showCategory />
      ))}
    </div>
  );
}

function Editorial() {
  const { data, error, loading, retry } = useApi<{ collections: { id: string; title: string; line: string; items: ContentItem[] }[] }>("/api/radar?section=editorial");
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (loading || !data) return <div className="h-80 animate-pulse rounded-[28px] bg-panel" />;
  return (
    <div className="space-y-20">
      {data.collections.map((c, k) => (
        <section key={c.id}>
          <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow !text-lavender">Colección editorial · 0{k + 1}</p>
              <TextReveal as="h2" text={c.title} className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-5xl" />
            </div>
            <p className="max-w-sm text-soft">{c.line}</p>
          </div>
          {c.items.length ? (
            <HorizontalScroller label={c.title} itemClassName="w-[160px] md:w-[200px]">
              {c.items.map((item, i) => (
                <ContentCard key={item.ref} item={item} index={i} showCategory />
              ))}
            </HorizontalScroller>
          ) : (
            <p className="text-sm text-soft">Esta colección se está preparando. Vuelve en un momento.</p>
          )}
        </section>
      ))}
    </div>
  );
}

function ForYouGrid() {
  const { user } = useLibrary();
  const { data, error, loading, retry } = useApi<{ recommendations: Recommendation[]; items: ContentItem[] }>("/api/for-you");
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (loading || !data) return <div className="h-80 animate-pulse rounded-[28px] bg-panel" />;
  if (!data.recommendations.length)
    return (
      <div className="space-y-8">
        <p className="max-w-xl text-soft">{user ? "Guarda o valora algunas cosas y esta sección se ajustará a ti." : "Inicia sesión y guarda lo que te gusta para recibir sugerencias personales."} Mientras tanto, esto es tendencia:</p>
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
