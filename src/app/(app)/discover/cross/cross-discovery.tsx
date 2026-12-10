"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Orbit } from "lucide-react";
import { ItemPicker } from "@/components/search/item-picker";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { EmptyState, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { useApi } from "@/hooks/use-api";
import type { Theme } from "@/lib/recommendations/taxonomy";
import { useT } from "@/i18n/client";
import type { ContentItem, Recommendation } from "@/types/content";

interface CrossResponse {
  seed: ContentItem;
  themes: Theme[];
  music: Recommendation[];
  artists: Recommendation[];
  movies: Recommendation[];
  series: Recommendation[];
  books: Recommendation[];
  errors: string[];
}

const SECTIONS: { key: keyof Pick<CrossResponse, "music" | "artists" | "movies" | "series" | "books">; title: string; eyebrow: string }[] = [
  { key: "music", title: "crossx.music", eyebrow: "common.categories.music" },
  { key: "artists", title: "crossx.artists", eyebrow: "common.categories.music" },
  { key: "movies", title: "crossx.movies", eyebrow: "common.categories.movies" },
  { key: "series", title: "crossx.series", eyebrow: "common.categories.series" },
  { key: "books", title: "crossx.books", eyebrow: "common.categories.books" },
];

export function CrossDiscovery() {
  const router = useRouter();
  const tr = useT();
  const params = useSearchParams();
  const ref = params.get("ref");
  const { data, error, loading, retry } = useApi<CrossResponse>(ref ? `/api/cross?ref=${encodeURIComponent(ref)}` : null);

  const pick = (item: ContentItem | null) => router.replace(item ? `/discover/cross?ref=${encodeURIComponent(item.ref)}` : "/discover/cross", { scroll: false });

  return (
    <div className="space-y-12">
      <div className="max-w-2xl">
        <ItemPicker label={tr("crossx.start")} value={data?.seed && data.seed.ref === ref ? data.seed : null} onChange={pick} />
      </div>

      {!ref && <EmptyState icon={Orbit} title={tr("crossx.pick")} text={tr("crossx.pickText")} />}
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />
          ))}
        </div>
      )}
      {data && !loading && (
        <>
          <div className="rounded-2xl border border-line bg-panel p-6">
            <p className="eyebrow mb-2">{tr("crossx.threads")}</p>
            {data.themes.length ? (
              <div className="flex flex-wrap gap-2">
                {data.themes.map((t) => (
                  <span key={t} className="rounded-full bg-fg px-3 py-1 text-sm text-canvas">{tr(`themes.${t}`)}</span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-soft">{tr("crossx.fewMeta")}</p>
            )}
          </div>
          {SECTIONS.filter((s) => s.key !== data.seed.category && !(s.key === "artists" && data.seed.category === "music")).map((s) => (
            <section key={s.key}>
              <SectionHeader eyebrow={tr(s.eyebrow)} title={tr(s.title)} />
              <RecommendationGrid recs={data[s.key]} source="cross" seedRef={data.seed.ref} empty={tr("crossx.none")} />
            </section>
          ))}
          {data.errors.length ? <p className="text-xs text-subtle">{tr("discoverx.sourcesDown", { list: data.errors.join(" · ") })}</p> : null}
        </>
      )}
    </div>
  );
}
