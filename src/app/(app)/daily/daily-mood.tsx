"use client";

/* eslint-disable @next/next/no-img-element -- catalog covers */
import { useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, Clapperboard, Disc3, RefreshCw, Tv, type LucideIcon } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useAccount } from "@/components/navigation/sidebar";
import { useQuickView } from "@/components/cards/quick-view";
import { FavoriteButton } from "@/components/cards/item-actions";
import { PreviewPlayer } from "@/components/cards/preview-player";
import { TiltCard } from "@/components/motion/interactive";
import { Aurora } from "@/components/motion/backgrounds";
import { EASE_OUT } from "@/components/motion/variants";
import { ErrorState } from "@/components/layout/primitives";
import { MOODS, type Mood, type MoodId } from "@/lib/recommendations/moods";
import { cn } from "@/lib/utils";
import type { Category, Recommendation } from "@/types/content";

interface DailyResponse { date: string; mood: Mood; picks: Record<Category, Recommendation | null>; errors: string[] }

const SLOTS: { key: Category; label: string; verb: string; icon: LucideIcon }[] = [
  { key: "music", label: "Una canción", verb: "para escuchar", icon: Disc3 },
  { key: "movies", label: "Una película", verb: "para ver esta noche", icon: Clapperboard },
  { key: "series", label: "Una serie", verb: "para empezar", icon: Tv },
  { key: "books", label: "Un libro", verb: "para leer", icon: BookOpen },
];

/** The visitor's local date (YYYY-MM-DD) — computed on the client so "today" matches their timezone. */
function useLocalDate() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },
    () => null,
  );
}

function intro(name: string | null, m: Mood | undefined) {
  const body = m
    ? `hoy MOOD ha elegido el ánimo «${m.label.toLowerCase()}»: ${m.line.charAt(0).toLowerCase()}${m.line.slice(1)} Cuatro piezas para acompañarte.`
    : "hoy, cuatro piezas elegidas para acompañar tu día.";
  return name ? `${name}, ${body}` : body.charAt(0).toUpperCase() + body.slice(1);
}

export function DailyMood() {
  const date = useLocalDate();
  const { name } = useAccount();
  const [mood, setMood] = useState<MoodId | null>(null);
  const url = date ? `/api/daily?date=${date}${mood ? `&mood=${mood}` : ""}` : null;
  const { data, error, loading, retry } = useApi<DailyResponse>(url);
  const pretty = useMemo(
    () => (date ? new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${date}T12:00:00`)) : ""),
    [date],
  );
  const m = data?.mood;

  return (
    <div className="space-y-14">
      <header className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 md:px-14 md:py-20">
        <Aurora colors={m ? [m.colors[0], m.colors[1], "#a78bfa"] : undefined} intensity={0.5} />
        <div className="relative">
          <p className="eyebrow !text-lavender first-letter:uppercase">{pretty || "Hoy"}</p>
          <AnimatePresence mode="wait">
            <motion.div key={m?.id ?? "loading"} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.6, ease: EASE_OUT }}>
              <h1 className="mt-4 max-w-4xl font-display text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] text-fg md:text-7xl">
                {m ? (
                  <>
                    Today feels{" "}
                    <span style={{ backgroundImage: `linear-gradient(100deg, ${m.colors[0]}, ${m.colors[1]})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{m.en.toLowerCase()}.</span>
                  </>
                ) : (
                  "Tu Daily Mood"
                )}
              </h1>
              <p className="mt-5 max-w-xl text-lg text-soft">
                {intro(name, m)}
              </p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-8 flex flex-wrap gap-2" role="radiogroup" aria-label="Cambiar el ánimo de hoy">
            {MOODS.map((x) => {
              const active = (mood ?? m?.id) === x.id;
              return (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMood(x.id)}
                  className={cn("rounded-full border px-3.5 py-1.5 text-xs font-medium transition", active ? "border-white/30 bg-white/15 text-fg" : "border-line text-soft hover:border-white/20 hover:text-fg")}
                >
                  {x.label}
                </button>
              );
            })}
            {mood && (
              <button type="button" onClick={() => setMood(null)} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-subtle hover:text-fg">
                <RefreshCw className="size-3" /> El del día
              </button>
            )}
          </div>
        </div>
      </header>

      {error && <ErrorState message={error.message} onRetry={retry} />}

      <div className="grid gap-6 xl:grid-cols-2">
        {SLOTS.map((s, i) => (
          <DailySlot key={s.key} slot={s} rec={data?.picks[s.key] ?? null} loading={loading || !date} index={i} />
        ))}
      </div>
    </div>
  );
}

function DailySlot({ slot, rec, loading, index }: { slot: (typeof SLOTS)[number]; rec: Recommendation | null; loading: boolean; index: number }) {
  const qv = useQuickView();
  const item = rec?.item;
  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.9, delay: index * 0.08, ease: EASE_OUT }}
      className="group relative flex gap-6 overflow-hidden rounded-[28px] border border-line bg-panel/70 p-5 md:p-6"
    >
      {item?.image && <img src={item.image} alt="" aria-hidden className="pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-[0.12] blur-3xl transition-opacity duration-700 group-hover:opacity-25" />}
      <button type="button" onClick={() => item && qv?.open(item)} data-cursor="card" data-cursor-label="VIEW DETAILS" className="relative w-[38%] shrink-0" aria-label={item ? `Ver ${item.title}` : slot.label} disabled={!item}>
        <TiltCard className={cn("rounded-2xl", item?.kind === "artist" && "rounded-full")}>
          <div className={cn("relative overflow-hidden rounded-2xl bg-line", slot.key === "music" ? "aspect-square" : "aspect-[2/3]")}>
            {loading ? <span className="absolute inset-0 animate-pulse bg-white/[0.04]" /> : item?.image && <img src={item.image} alt={item.title} className="absolute inset-0 size-full object-cover" referrerPolicy="no-referrer" />}
          </div>
        </TiltCard>
      </button>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <p className="eyebrow flex items-center gap-2 !text-lavender">
          <slot.icon className="size-3.5" /> {slot.label} · {slot.verb}
        </p>
        {loading ? (
          <div className="mt-4 space-y-2">
            <div className="h-6 w-3/4 animate-pulse rounded bg-line" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-line/70" />
          </div>
        ) : item ? (
          <>
            <h2 className="mt-3 line-clamp-2 font-heading text-2xl font-extrabold leading-tight tracking-[-0.02em] text-fg">{item.title}</h2>
            {item.subtitle && <p className="mt-1 line-clamp-1 text-soft">{item.subtitle}</p>}
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-soft">{rec?.explanation}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-4">
              {item.provider === "deezer" && item.kind === "track" && item.meta?.hasPreview ? <PreviewPlayer trackRef={item.ref} title={item.title} /> : <span />}
              <FavoriteButton item={item} />
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm text-soft">Hoy no encontramos nada nuevo aquí para este ánimo. Prueba con otro.</p>
        )}
      </div>
    </motion.article>
  );
}

