"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { ArrowRight, BookOpen, Clapperboard, Disc3, Tv, type LucideIcon } from "lucide-react";
import { EASE_OUT } from "@/components/motion/variants";
import { MOODS } from "@/lib/recommendations/moods";
import { cn } from "@/lib/utils";
import type { ContentItem } from "@/types/content";

interface World { href: string; label: string; en: string; text: string; icon: LucideIcon; items: ContentItem[] }

/**
 * Sticky cinematic section: a large image stack stays pinned on the left while the four
 * worlds (music, movies, series, books) scroll past on the right. The image, counter and
 * progress line follow the active step.
 */
export function WorldsStory({ music, movies, series, books }: { music: ContentItem[]; movies: ContentItem[]; series: ContentItem[]; books: ContentItem[] }) {
  const worlds: World[] = [
    { href: "/music", label: "Música", en: "Sound", text: "Artistas, álbumes y canciones de todo el mundo, con 30 segundos para escuchar antes de decidir.", icon: Disc3, items: music },
    { href: "/movies", label: "Películas", en: "Cinema", text: "Del clásico en blanco y negro al estreno de esta semana, con sinopsis, reparto y títulos parecidos.", icon: Clapperboard, items: movies },
    { href: "/series", label: "Series", en: "Stories", text: "Historias largas para quedarse a vivir en ellas: temporadas, creadores y lo que se emite hoy.", icon: Tv, items: series },
    { href: "/books", label: "Libros", en: "Pages", text: "Por título, autor o temática. Portadas, descripciones y tu propia lista de lectura.", icon: BookOpen, items: books },
  ];
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(worlds.length - 1, Math.floor(v * worlds.length))));
  const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const w = worlds[step];
  const covers = w.items.filter((i) => i.image).slice(0, 3);

  return (
    <section id="worlds" ref={ref} className="relative" style={{ height: reduce ? "auto" : `${worlds.length * 85}vh` }}>
      <div className={cn("mx-auto max-w-[1320px] px-5 md:px-10", !reduce && "sticky top-0 flex h-[100svh] items-center")}>
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          {/* pinned visual */}
          <div className="relative order-2 aspect-[4/3.4] lg:order-1">
            <AnimatePresence mode="popLayout">
              {covers.map((c, i) => (
                <motion.img
                  key={`${w.href}-${c.ref}`}
                  src={c.image ?? undefined}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={cn(
                    "absolute rounded-3xl object-cover shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.06)]",
                    w.href === "/music" ? "aspect-square" : "aspect-[2/3]",
                    i === 0 && "left-[22%] top-[4%] z-30 w-[46%]",
                    i === 1 && "left-0 top-[22%] z-20 w-[36%]",
                    i === 2 && "right-0 top-[18%] z-10 w-[36%]",
                  )}
                  initial={{ opacity: 0, y: 80, rotate: i === 1 ? -14 : i === 2 ? 14 : 0, scale: 0.9, clipPath: "inset(100% 0% 0% 0% round 24px)" }}
                  animate={{ opacity: 1, y: 0, rotate: i === 1 ? -6 : i === 2 ? 6 : 0, scale: 1, clipPath: "inset(0% 0% 0% 0% round 24px)" }}
                  exit={{ opacity: 0, y: -60, scale: 0.95, filter: "blur(10px)" }}
                  transition={{ duration: 0.9, delay: i * 0.08, ease: EASE_OUT }}
                />
              ))}
            </AnimatePresence>
            <div aria-hidden className="absolute inset-[10%] -z-10 rounded-full bg-violet/20 blur-[90px]" />
          </div>

          {/* changing copy */}
          <div className="order-1 lg:order-2">
            <div className="mb-8 flex items-center gap-4">
              <span className="font-heading text-sm tabular-nums text-lavender">0{step + 1}</span>
              <div className="relative h-px w-40 bg-line">
                <motion.span className="absolute inset-y-0 left-0 bg-mood-gradient" style={{ width: bar }} />
              </div>
              <span className="font-heading text-sm tabular-nums text-subtle">0{worlds.length}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={w.href} initial={{ opacity: 0, y: 30, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -24, filter: "blur(8px)" }} transition={{ duration: 0.6, ease: EASE_OUT }}>
                <p className="eyebrow mb-4 flex items-center gap-2 !text-lavender">
                  <w.icon className="size-4" /> {w.label}
                </p>
                <h2 className="font-display text-6xl font-extrabold tracking-[-0.05em] text-fg md:text-8xl">{w.en}.</h2>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-soft">{w.text}</p>
                <Link href={w.href} className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-fg">
                  <span className="border-b border-violet pb-0.5">Entrar en {w.label.toLowerCase()}</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </AnimatePresence>
            <ul className="mt-12 flex gap-2" aria-label="Mundos">
              {worlds.map((x, i) => (
                <li key={x.href} className={cn("h-1 rounded-full transition-all duration-500", i === step ? "w-10 bg-lavender" : "w-4 bg-line")} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Sticky mood sequence: the whole section re-tints as each mood takes the stage. */
export function MoodSequence() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setI(Math.min(MOODS.length - 1, Math.floor(v * MOODS.length))));
  const m = MOODS[i];

  if (reduce) {
    return (
      <section className="mx-auto max-w-[1320px] px-5 py-24 md:px-10">
        <h2 className="font-display text-4xl font-extrabold text-fg">Empieza por cómo te sientes.</h2>
        <div className="mt-8 flex flex-wrap gap-2">
          {MOODS.map((x) => (
            <Link key={x.id} href={`/mood?m=${x.id}`} className="rounded-full border border-line px-4 py-2 text-fg">{x.en}</Link>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative" style={{ height: `${MOODS.length * 42}vh` }}>
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <motion.div
          aria-hidden
          className="absolute inset-0"
          animate={{ background: `radial-gradient(60% 60% at 30% 40%, ${m.colors[0]}38, transparent 70%), radial-gradient(50% 55% at 75% 65%, ${m.colors[1]}40, transparent 70%)` }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
        />
        <div className="relative mx-auto grid w-full max-w-[1320px] gap-10 px-5 md:px-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="eyebrow mb-6">Mood Explorer · {String(i + 1).padStart(2, "0")} / {MOODS.length}</p>
            <AnimatePresence mode="wait">
              <motion.div key={m.id} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -60 }} transition={{ duration: 0.55, ease: EASE_OUT }}>
                <h2 className="font-display text-[clamp(3.5rem,12vw,11rem)] font-extrabold leading-[0.85] tracking-[-0.06em]" style={{ backgroundImage: `linear-gradient(100deg, #f8f7fc 10%, ${m.colors[0]} 55%, ${m.colors[1]})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                  {m.en}.
                </h2>
                <p className="mt-6 max-w-lg text-xl text-soft">{m.line}</p>
              </motion.div>
            </AnimatePresence>
            <Link href={`/mood?m=${m.id}`} className="mt-10 inline-flex h-12 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 text-sm font-semibold text-fg backdrop-blur transition hover:bg-white/10">
              Explorar «{m.label}» <ArrowRight className="size-4" />
            </Link>
          </div>
          <ol className="hidden gap-1.5 lg:grid" aria-label="Moods">
            {MOODS.map((x, k) => (
              <li key={x.id} className={cn("text-right font-heading text-sm transition-all duration-500", k === i ? "translate-x-0 text-fg" : "translate-x-2 text-subtle/60")}>
                {x.en}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
