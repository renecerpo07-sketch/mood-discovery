"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Smile, Shuffle } from "lucide-react";
import { MoodPicker } from "@/components/search/mood-picker";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { Chip, EmptyState, ErrorState, SectionHeader } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { trackMood } from "@/lib/database/repo";
import { isMoodId, type Mood, type MoodId } from "@/lib/recommendations/moods";
import type { Recommendation } from "@/types/content";

interface MoodResponse { mood: Mood; movies: Recommendation[]; series: Recommendation[]; music: Recommendation[]; books: Recommendation[]; errors: string[] }

const TABS = [
  { key: "all", label: "Todo" },
  { key: "music", label: "Música" },
  { key: "movies", label: "Películas" },
  { key: "series", label: "Series" },
  { key: "books", label: "Libros" },
] as const;

export function MoodExplorer() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("m") ?? "";
  const mood = isMoodId(raw) ? raw : null;
  const [pageState, setPageState] = useState({ mood, page: 1 });
  const page = pageState.mood === mood ? pageState.page : 1; // reset page when the mood changes
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const { user } = useLibrary();
  const { data, error, loading, retry } = useApi<MoodResponse>(mood ? `/api/mood?mood=${mood}&page=${page}` : null);

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (mood && sb && user) trackMood(sb, mood).catch(() => {});
  }, [mood, user]);

  const choose = (id: MoodId) => router.replace(`/mood?m=${id}`, { scroll: false });
  const sections = (["music", "movies", "series", "books"] as const).filter((k) => tab === "all" || tab === k);
  const titles = { music: "Para escuchar", movies: "Para ver esta noche", series: "Para quedarse varios capítulos", books: "Para leer despacio" };

  return (
    <div className="space-y-12">
      <MoodPicker value={mood ? [mood] : []} onChange={choose} />

      {!mood && <EmptyState icon={Smile} title="Elige cómo te sientes" text="No hay respuestas incorrectas. Puedes cambiar de estado de ánimo cuando quieras." />}
      {error && <ErrorState message={error.message} onRetry={retry} />}

      {mood && (
        <div>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex flex-wrap gap-2">
              {TABS.map((t) => (
                <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</Chip>
              ))}
            </div>
            <Button variant="outline" className="rounded-full bg-panel" onClick={() => setPageState({ mood, page: (page % 5) + 1 })} disabled={loading}>
              <Shuffle /> Otras opciones
            </Button>
          </div>
          {loading ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />)}
            </div>
          ) : (
            data && (
              <div className="space-y-14">
                {sections.map((k) => (
                  <section key={k}>
                    <SectionHeader eyebrow={data.mood.label} title={titles[k]} />
                    <RecommendationGrid recs={data[k]} source="mood" empty="Esta fuente no devolvió resultados para este estado de ánimo." />
                  </section>
                ))}
                {data.errors.length ? <p className="text-xs text-subtle">Algunas fuentes no respondieron: {data.errors.join(" · ")}</p> : null}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
