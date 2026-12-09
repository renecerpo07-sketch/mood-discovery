"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Orbit } from "lucide-react";
import { ItemPicker } from "@/components/search/item-picker";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { EmptyState, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { useApi } from "@/hooks/use-api";
import { THEME_LABEL, type Theme } from "@/lib/recommendations/taxonomy";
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
  { key: "music", title: "Canciones con una atmósfera parecida", eyebrow: "Música" },
  { key: "artists", title: "Artistas que encajan", eyebrow: "Música" },
  { key: "movies", title: "Películas con el mismo pulso", eyebrow: "Cine" },
  { key: "series", title: "Series con narrativas afines", eyebrow: "Series" },
  { key: "books", title: "Libros con temáticas relacionadas", eyebrow: "Libros" },
];

export function CrossDiscovery() {
  const router = useRouter();
  const params = useSearchParams();
  const ref = params.get("ref");
  const { data, error, loading, retry } = useApi<CrossResponse>(ref ? `/api/cross?ref=${encodeURIComponent(ref)}` : null);

  const pick = (item: ContentItem | null) => router.replace(item ? `/discover/cross?ref=${encodeURIComponent(item.ref)}` : "/discover/cross", { scroll: false });

  return (
    <div className="space-y-12">
      <div className="max-w-2xl">
        <ItemPicker label="Punto de partida" value={data?.seed && data.seed.ref === ref ? data.seed : null} onChange={pick} />
      </div>

      {!ref && <EmptyState icon={Orbit} title="Elige una obra para empezar" text="Puede ser una película, una serie, una canción o un libro." />}
      {error && <ErrorState message={error.message} onRetry={retry} />}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-sand/50" />
          ))}
        </div>
      )}
      {data && !loading && (
        <>
          <div className="rounded-2xl border border-sand bg-paper p-6">
            <p className="eyebrow mb-2">Hilos detectados</p>
            {data.themes.length ? (
              <div className="flex flex-wrap gap-2">
                {data.themes.map((t) => (
                  <span key={t} className="rounded-full bg-charcoal px-3 py-1 text-sm text-ivory">{THEME_LABEL[t]}</span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-mocha">Este título tiene pocos metadatos temáticos; usamos tu perfil para tender puentes.</p>
            )}
          </div>
          {SECTIONS.filter((s) => s.key !== data.seed.category && !(s.key === "artists" && data.seed.category === "music")).map((s) => (
            <section key={s.key}>
              <SectionHeader eyebrow={s.eyebrow} title={s.title} />
              <RecommendationGrid recs={data[s.key]} source="cross" seedRef={data.seed.ref} empty="No encontramos conexiones fiables en este catálogo." />
            </section>
          ))}
          {data.errors.length ? <p className="text-xs text-taupe">Algunas fuentes no respondieron: {data.errors.join(" · ")}</p> : null}
        </>
      )}
    </div>
  );
}
