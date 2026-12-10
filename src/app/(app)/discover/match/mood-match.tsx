"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { GitCompareArrows } from "lucide-react";
import { useT } from "@/i18n/client";
import { ItemPicker } from "@/components/search/item-picker";
import { Cover, EmptyState, ErrorState } from "@/components/layout/primitives";
import { TierBadge } from "@/components/cards/content-card";
import { useApi } from "@/hooks/use-api";
import type { MatchResult } from "@/lib/recommendations/engine";
import { itemHref, type ContentItem } from "@/types/content";
import { cn } from "@/lib/utils";

interface MatchResponse { a: ContentItem; b: ContentItem; result: MatchResult; personalized: boolean }

function Tags({ items, tone = "light" }: { items: string[]; tone?: "dark" | "light" }) {
  if (!items.length) return <p className="text-sm text-subtle">—</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <span key={t} className={cn("rounded-full px-2.5 py-1 text-xs", tone === "dark" ? "bg-fg text-canvas" : "bg-line/60 text-soft")}>{t}</span>
      ))}
    </div>
  );
}

export function MoodMatch() {
  const router = useRouter();
  const t = useT();
  const params = useSearchParams();
  const a = params.get("a");
  const b = params.get("b");
  const { data, error, loading, retry } = useApi<MatchResponse>(a && b ? `/api/match?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}` : null);
  const seedA = useApi<{ item: ContentItem }>(a && !b ? `/api/item?ref=${encodeURIComponent(a)}` : null);
  const seedB = useApi<{ item: ContentItem }>(b && !a ? `/api/item?ref=${encodeURIComponent(b)}` : null);

  const set = (key: "a" | "b", item: ContentItem | null) => {
    const next = new URLSearchParams(params.toString());
    if (item) next.set(key, item.ref);
    else next.delete(key);
    router.replace(`/discover/match?${next}`, { scroll: false });
  };

  const valueA = data?.a ?? seedA.data?.item ?? null;
  const valueB = data?.b ?? seedB.data?.item ?? null;
  const r = data?.result;

  return (
    <div className="space-y-10">
      <div className="grid items-start gap-6 md:grid-cols-[1fr_auto_1fr]">
        <ItemPicker label={t("matchx.workA")} value={a ? valueA : null} onChange={(i) => set("a", i)} />
        <div className="hidden pt-10 md:block"><GitCompareArrows className="size-5 text-subtle" /></div>
        <ItemPicker label={t("matchx.workB")} value={b ? valueB : null} onChange={(i) => set("b", i)} />
      </div>

      {!(a && b) && <EmptyState icon={GitCompareArrows} title={t("matchx.pickTwo")} text={t("matchx.pickTwoText")} />}
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && <div className="h-72 animate-pulse rounded-3xl bg-line/50" />}

      {data && r && !loading && (
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden rounded-3xl border border-line bg-panel">
          <div className="grid gap-8 p-6 md:grid-cols-[1fr_auto_1fr] md:items-center md:p-10">
            {[data.a, data.b].map((it, i) => (
              <Link key={it.ref} href={itemHref(it)} className={cn("flex items-center gap-4", i === 1 && "md:order-3 md:flex-row-reverse md:text-right")}>
                <Cover src={it.image} alt={it.title} category={it.category} className={cn("w-20 shrink-0", it.category === "music" ? "aspect-square" : "aspect-[2/3]")} rounded="rounded-lg" />
                <div>
                  <p className="font-heading text-lg font-bold leading-tight text-fg">{it.title}</p>
                  <p className="text-xs text-subtle">{[it.subtitle, it.year].filter(Boolean).join(" · ")}</p>
                  {r.preferred === (i === 0 ? "a" : "b") && <span className="mt-2 inline-block rounded-full bg-fg px-2.5 py-0.5 text-[11px] text-canvas">{t("matchx.closer")}</span>}
                </div>
              </Link>
            ))}
            <div className="flex flex-col items-center md:order-2">
              <div className="relative flex size-36 items-center justify-center">
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="var(--mood-line)" strokeWidth="6" />
                  <motion.circle cx="50" cy="50" r="44" fill="none" stroke="var(--tone)" strokeWidth="6" strokeLinecap="round" strokeDasharray={276.5} initial={{ strokeDashoffset: 276.5 }} animate={{ strokeDashoffset: 276.5 * (1 - r.score) }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
                </svg>
                <span className="font-heading text-4xl font-extrabold tabular-nums text-fg">{Math.round(r.score * 100)}<span className="text-lg">%</span></span>
              </div>
              <p className="mt-3 font-heading text-lg font-bold text-fg">{r.levelLabel}</p>
              <TierBadge tier={r.tier} className="mt-1.5" />
            </div>
          </div>
          <div className="border-t border-line bg-canvas/60 px-6 py-5 text-center text-[15px] text-soft md:px-10">{r.summary}</div>
          <div className="grid gap-8 border-t border-line p-6 md:grid-cols-3 md:p-10">
            <div className="space-y-5">
              <div><p className="eyebrow mb-2">{t("matchx.sharedThemes")}</p><Tags items={r.sharedThemes} tone="dark" /></div>
              <div><p className="eyebrow mb-2">{t("matchx.sharedGenres")}</p><Tags items={r.sharedGenres} /></div>
            </div>
            <div className="space-y-5">
              <div><p className="eyebrow mb-2">{t("matchx.onlyIn", { title: data.a.title })}</p><Tags items={r.onlyA} /></div>
              <div><p className="eyebrow mb-2">{t("matchx.onlyIn", { title: data.b.title })}</p><Tags items={r.onlyB} /></div>
            </div>
            <div className="space-y-5">
              <div><p className="eyebrow mb-2">{t("matchx.sharedCreators")}</p><Tags items={r.sharedCreators} /></div>
              <div><p className="eyebrow mb-2">{t("matchx.sharedKeywords")}</p><Tags items={r.sharedKeywords} /></div>
              <div><p className="eyebrow mb-2">{t("matchx.gap")}</p><p className="text-sm text-fg">{r.yearGap === null ? "—" : r.yearGap === 0 ? t("matchx.sameYear") : t("matchx.years", { count: r.yearGap })}</p></div>
            </div>
          </div>
          {!data.personalized && <p className="border-t border-line px-6 py-4 text-xs text-subtle md:px-10">{t("matchx.signIn")}</p>}
        </motion.section>
      )}
    </div>
  );
}
