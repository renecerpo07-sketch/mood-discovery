"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { RecommendationCard } from "@/components/cards/content-card";
import { Chip, EmptyState, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { logRecommendation } from "@/lib/database/repo";
import { TIER_LABEL, type ContentItem, type Recommendation, type Tier } from "@/types/content";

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
  const onOpen = useLogOpen(source);
  const counts = useMemo(() => Object.fromEntries(TIERS.map((t) => [t, recs.filter((r) => r.tier === t).length])), [recs]);
  const shown = tier === "all" ? recs : recs.filter((r) => r.tier === tier);
  if (!recs.length) return <EmptyState icon={Sparkles} title="Sin coincidencias suficientes" text={empty ?? "Los catálogos no devolvieron contenido comparable. Prueba con otro título."} />;
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        <Chip active={tier === "all"} onClick={() => setTier("all")}>Todo ({recs.length})</Chip>
        {TIERS.filter((t) => counts[t]).map((t) => (
          <Chip key={t} active={tier === t} onClick={() => setTier(t)}>
            {TIER_LABEL[t]} ({counts[t]})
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
  const { data, error, loading, retry } = useApi<{ recommendations: Recommendation[]; errors: string[] }>(`/api/similar?ref=${encodeURIComponent(item.ref)}`);
  const noun = item.category === "music" ? "canciones y artistas" : item.category === "books" ? "libros" : item.category === "series" ? "series" : "películas";
  return (
    <section>
      <SectionHeader eyebrow="Motor de similitud MOOD" title={`Si te gusta, prueba estas ${noun}`} />
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-soft">
        Calculado comparando géneros, temáticas, palabras clave, creadores, época e idioma, ajustado a tus valoraciones. Cada resultado explica por qué aparece.
      </p>
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />
          ))}
        </div>
      )}
      {data && <RecommendationGrid recs={data.recommendations} source="similar" seedRef={item.ref} />}
      {data?.errors.length ? <p className="mt-4 text-xs text-subtle">Algunas fuentes no respondieron: {data.errors.join(" · ")}</p> : null}
    </section>
  );
}
