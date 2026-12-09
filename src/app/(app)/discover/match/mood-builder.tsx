"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { MoodPicker } from "@/components/search/mood-picker";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { ErrorState } from "@/components/layout/primitives";
import { useApi } from "@/hooks/use-api";
import { MOOD_BY_ID, type Mood, type MoodId } from "@/lib/recommendations/moods";
import { cn } from "@/lib/utils";
import type { Category, Recommendation } from "@/types/content";

interface Response { mood: Mood; blendedWith: Mood | null; recommendations: Recommendation[]; errors: string[] }

const CATEGORIES: { id: Category | null; label: string }[] = [
  { id: null, label: "Todo" },
  { id: "music", label: "Música" },
  { id: "movies", label: "Películas" },
  { id: "series", label: "Series" },
  { id: "books", label: "Libros" },
];

// Mirrors EXPERIENCES in the catalog service (server-only module).
const EXPERIENCES = [
  { id: "comfort", label: "Reconfortante" },
  { id: "intense", label: "Intensa" },
  { id: "thoughtful", label: "Que me haga pensar" },
  { id: "escape", label: "Evasión" },
  { id: "inspiring", label: "Inspiradora" },
] as const;

const ENERGY = ["Muy baja", "Baja", "Media", "Alta", "Al máximo"];

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn("relative rounded-full border px-4 py-2 text-sm transition-colors", active ? "border-transparent text-canvas" : "border-line text-soft hover:border-white/20 hover:text-fg")}
    >
      {active && <motion.span layoutId={`pill-${String(children)}`} className="absolute inset-0 rounded-full bg-mood-gradient" />}
      <span className="relative">{children}</span>
    </button>
  );
}

/** Mood Match builder: mood → category → energy → desired experience → genres (filtered from real results). */
export function MoodBuilder() {
  const [mood, setMood] = useState<MoodId | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [experience, setExperience] = useState<string | null>(null);
  const [genres, setGenres] = useState<string[]>([]);
  const effectiveEnergy = energy ?? (mood ? MOOD_BY_ID[mood].energy : 3);

  const url = mood
    ? `/api/mood-match?mood=${mood}${category ? `&category=${category}` : ""}&energy=${effectiveEnergy}${experience ? `&experience=${experience}` : ""}`
    : null;
  const { data, error, loading, retry } = useApi<Response>(url);

  const genreOptions = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of data?.recommendations ?? []) for (const g of r.item.genres) count.set(g, (count.get(g) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([g]) => g);
  }, [data]);
  const recs = (data?.recommendations ?? []).filter((r) => !genres.length || r.item.genres.some((g) => genres.includes(g)));

  return (
    <section className="space-y-10">
      <div className="space-y-3">
        <p className="eyebrow !text-lavender">1 · Tu ánimo</p>
        <MoodPicker compact value={mood ? [mood] : []} onChange={(id) => { setMood(id); setEnergy(null); setGenres([]); }} />
      </div>

      {mood && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="grid gap-8 rounded-[28px] border border-line bg-panel/60 p-6 md:grid-cols-3 md:p-8">
          <div className="space-y-3">
            <p className="eyebrow !text-lavender">2 · Categoría</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <Pill key={c.label} active={category === c.id} onClick={() => { setCategory(c.id); setGenres([]); }}>{c.label}</Pill>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <p className="eyebrow !text-lavender">3 · Nivel de energía</p>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={effectiveEnergy}
              onChange={(e) => setEnergy(Number(e.target.value))}
              aria-valuetext={ENERGY[effectiveEnergy - 1]}
              className="w-full accent-violet"
              aria-label="Nivel de energía"
            />
            <p className="text-sm text-soft">{ENERGY[effectiveEnergy - 1]}{data?.blendedWith ? ` · mezclado con «${data.blendedWith.label.toLowerCase()}»` : ""}</p>
          </div>
          <div className="space-y-3">
            <p className="eyebrow !text-lavender">4 · Experiencia</p>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCES.map((x) => (
                <Pill key={x.id} active={experience === x.id} onClick={() => setExperience(experience === x.id ? null : x.id)}>{x.label}</Pill>
              ))}
            </div>
          </div>
          {genreOptions.length > 0 && (
            <div className="space-y-3 md:col-span-3">
              <p className="eyebrow !text-lavender">5 · Géneros (de los resultados)</p>
              <div className="flex flex-wrap gap-2">
                {genreOptions.map((g) => (
                  <Pill key={g} active={genres.includes(g)} onClick={() => setGenres((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]))}>{g}</Pill>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {error && <ErrorState message={error.message} onRetry={retry} />}
      {mood && loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-panel" />)}
        </div>
      )}
      {data && !loading && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-sm text-soft"><Sparkles className="size-4 text-lavender" /> {recs.length} coincidencias para tu combinación</p>
          <RecommendationGrid recs={recs} source="mood" empty="Ninguna obra encaja con todos los filtros. Quita algún género o cambia la experiencia." />
        </div>
      )}
    </section>
  );
}
