"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { History } from "lucide-react";
import { Rail } from "@/components/carousels/rail";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { Cover, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { TierBadge } from "@/components/cards/content-card";
import { MoodPicker } from "@/components/search/mood-picker";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { listRecommendationHistory, type HistoryRow } from "@/lib/database/repo";
import { THEME_LABEL, type Theme } from "@/lib/recommendations/taxonomy";
import { itemHref, type ContentItem, type Recommendation } from "@/types/content";

export function ForYou() {
  const { data, error, loading, retry } = useApi<{ themes: Theme[]; items: ContentItem[]; recommendations: Recommendation[]; errors: string[] }>("/api/for-you");
  return (
    <section>
      <SectionHeader
        eyebrow="Recomendaciones para ti"
        title={data?.themes.length ? `Porque te atrae ${data.themes.map((t) => THEME_LABEL[t]).slice(0, 2).join(" y ")}` : "Para empezar"}
      />
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-sand/50" />)}
        </div>
      )}
      {data && data.recommendations.length > 0 && <RecommendationGrid recs={data.recommendations} source="for-you" />}
      {data && !data.recommendations.length && (
        <>
          <p className="mb-6 max-w-xl text-sm text-mocha">Aún no conocemos tus gustos. Mientras tanto, esto es lo que más se está viendo esta semana. Guarda o valora cualquier cosa y esta sección cambiará.</p>
          <Rail title="Tendencias de la semana" items={data.items} showCategory />
        </>
      )}
    </section>
  );
}

export function DashboardMoods() {
  const router = useRouter();
  return <MoodPicker compact value={[]} onChange={(id) => router.push(`/mood?m=${id}`)} />;
}

export function RecentDiscoveries() {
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
      <SectionHeader eyebrow="Historial" title="Descubrimientos recientes" action={<History className="size-4 text-taupe" />} />
      <div className="scrollbar-none -mx-5 flex gap-4 overflow-x-auto px-5 md:mx-0 md:px-0">
        {rows.map((r) => (
          <Link key={r.id} href={itemHref({ ref: r.item_ref, category: r.category })} className="group w-40 shrink-0">
            <Cover src={r.image_url} alt={r.title} category={r.category} className={r.category === "music" ? "aspect-square" : "aspect-[2/3]"} />
            <p className="mt-2 line-clamp-1 text-sm font-medium text-charcoal">{r.title}</p>
            {r.tier && <TierBadge tier={r.tier} className="mt-1 h-5 text-[10px]" />}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Time-of-day greeting computed in the visitor's own timezone. */
export function Greeting({ name }: { name: string }) {
  const hello = useSyncExternalStore(
    () => () => {},
    () => {
      const h = new Date().getHours();
      return h < 6 ? "Buenas noches" : h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
    },
    () => "Hola",
  );
  return <>{hello}, {name}.</>;
}
