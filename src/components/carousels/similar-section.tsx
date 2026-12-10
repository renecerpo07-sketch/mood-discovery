"use client";

import { useMemo, useState } from "react";
import { KeyIdeas, type KeyIdeasData } from "@/components/cards/semantic-insight";
import { Sparkles } from "lucide-react";
import { RecommendationCard } from "@/components/cards/content-card";
import { Chip, EmptyState, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { logRecommendation } from "@/lib/database/repo";
import type { ContentItem, Recommendation, Tier } from "@/types/content";
import { useT } from "@/i18n/client";

const TIERS: Tier[] = ["very-close", "similar", "related", "unexpected"];

export function useLogOpen(source: Parameters<typeof logRecommendation>[2]) {
  const { user } = useLibrary();
  return (rec: Recommendation) => {
    const sb = getBrowserSupabase();
    if (sb && user) logRecommendation(sb, rec, source).catch(() => {});
  };
}

export function RecommendationGrid({ recs, source, empty, seedRef }: { recs: Recommendation[]; source: Parameters<typeof logRecommendation>[2]; empty?: string; seedRef?: string }) {
  const [tier, setTier] = useState<Tier | "all">("all");
  const tr = useT();
  const onOpen = useLogOpen(source);
  const counts = useMemo(() => Object.fromEntries(TIERS.map((t) => [t, recs.filter((r) => r.tier === t).length])), [recs]);
  const shown = tier === "all" ? recs : recs.filter((r) => r.tier === tier);
  if (!recs.length) return <EmptyState icon={Sparkles} title={tr("cards.noMatches")} text={empty ?? tr("cards.noMatchesText")} />;
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        <Chip active={tier === "all"} onClick={() => setTier("all")}>{tr("search.all")} ({recs.length})</Chip>
        {TIERS.filter((t) => counts[t]).map((t) => (
          <Chip key={t} active={tier === t} onClick={() => setTier(t)}>
            {tr(`tiers.${t}`)} ({counts[t]})
          </Chip>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {shown.map((rec, i) => (
          <RecommendationCard key={rec.item.ref} rec={rec} index={i} onOpen={onOpen} seedRef={seedRef} />
        ))}
      </div>
    </div>
  );
}

export function SimilarSection({ item }: { item: ContentItem }) {
  const { data, error, loading, retry } = useApi<{ recommendations: Recommendation[]; errors: string[]; seedSemantics?: { keyIdeas?: KeyIdeasData } | null }>(`/api/similar?ref=${encodeURIComponent(item.ref)}`);
  const t = useT();
  return (
    <section>
      <SectionHeader eyebrow={t("cards.engine")} title={t(`cards.tryThese.${item.category}`)} />
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-soft">
        {t("cards.engineText")}
      </p>
      {data?.seedSemantics?.keyIdeas && (
        <div className="mb-6 max-w-2xl rounded-2xl border border-line bg-panel/70 px-4 py-3">
          <KeyIdeas ideas={data.seedSemantics.keyIdeas} detailed className="!mt-0 text-[12.5px]" />
        </div>
      )}
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />
          ))}
        </div>
      )}
      {data && <RecommendationGrid recs={data.recommendations} source="similar" seedRef={item.ref} />}
      {data?.errors.length ? <p className="mt-4 text-xs text-subtle">{t("discoverx.sourcesDown", { list: data.errors.join(" · ") })}</p> : null}
    </section>
  );
}
