"use client";

/* eslint-disable @next/next/no-img-element -- catalog covers from many CDNs */
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { ArrowDown, ArrowRight, Search } from "lucide-react";
import { Aurora, GridGlow, Particles } from "@/components/motion/backgrounds";
import { TextReveal } from "@/components/motion/text-reveal";
import { GlowButton } from "@/components/motion/glow-button";
import { useFinePointer } from "@/components/motion/interactive";
import { useCommandSearch } from "@/components/search/command-search";
import { useQuickView } from "@/components/cards/quick-view";
import { useI18n } from "@/i18n/client";
import { EASE_OUT } from "@/components/motion/variants";
import { cn } from "@/lib/utils";
import type { ContentItem } from "@/types/content";

/** Where each floating cover sits (percent of the stage), its size, tilt and depth. */
const SLOTS = [
  { x: 1, y: 12, w: 13, r: -8, depth: 0.9 },
  { x: 3, y: 60, w: 11, r: 6, depth: 0.55 },
  { x: 85, y: 9, w: 13, r: 7, depth: 1 },
  { x: 86, y: 58, w: 11, r: -6, depth: 0.6 },
  { x: 17, y: 82, w: 8, r: 4, depth: 0.35 },
  { x: 18, y: 4, w: 8, r: 3, depth: 0.3 },
  { x: 74, y: 3, w: 8, r: -4, depth: 0.4 },
  { x: 75, y: 82, w: 8, r: -3, depth: 0.45 },
];

function FloatingCover({ item, slot, i, mx, my, scroll }: { item: ContentItem; slot: (typeof SLOTS)[number]; i: number; mx: MotionValue<number>; my: MotionValue<number>; scroll: MotionValue<number> }) {
  const qv = useQuickView();
  const x = useTransform(mx, (v) => v * 40 * slot.depth);
  const yMouse = useTransform(my, (v) => v * 30 * slot.depth);
  const yScroll = useTransform(scroll, [0, 1], [0, -380 * slot.depth]);
  const y = useTransform([yMouse, yScroll] as MotionValue<number>[], ([a, b]: number[]) => a + b);
  const rotate = useTransform(scroll, [0, 1], [slot.r, slot.r * -1.5]);
  const square = item.category === "music";
  return (
    <motion.button
      type="button"
      onClick={() => qv?.open(item)}
      data-cursor="card"
      data-cursor-label="VIEW DETAILS"
      aria-label={`Ver ${item.title}`}
      className="pointer-events-auto absolute hidden md:block"
      style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.w}%`, x, y, rotate, zIndex: Math.round(slot.depth * 10) }}
      initial={{ opacity: 0, scale: 0.7, filter: "blur(12px)" }}
      animate={{ opacity: 0.35 + slot.depth * 0.65, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 1.4, delay: 0.5 + i * 0.09, ease: EASE_OUT }}
      whileHover={{ scale: 1.06, opacity: 1 }}
    >
      <span
        className={cn("block overflow-hidden rounded-2xl bg-panel shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.07)]", square ? "aspect-square" : "aspect-[2/3]")}
        style={{ animation: `mood-float ${7 + (i % 4)}s ease-in-out ${i * -0.8}s infinite` }}
      >
        {item.image && <img src={item.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" loading={i < 4 ? "eager" : "lazy"} />}
      </span>
    </motion.button>
  );
}

export function Hero({ covers, signedIn }: { covers: ContentItem[]; signedIn: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { t, locale } = useI18n();
  const fine = useFinePointer();
  const search = useCommandSearch();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const mx = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 });
  const titleY = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const titleScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, 220]);

  return (
    <section
      ref={ref}
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden"
      onPointerMove={(e) => {
        if (!fine) return;
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <motion.div className="absolute inset-0 -z-10" style={reduce ? undefined : { y: auroraY }}>
        <Aurora intensity={0.7} />
        <GridGlow />
        <Particles count={42} />
      </motion.div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-canvas" />

      <div className="pointer-events-none absolute inset-0 mx-auto max-w-[1500px]">
        {!reduce && covers.slice(0, SLOTS.length).map((c, i) => <FloatingCover key={c.ref} item={c} slot={SLOTS[i]} i={i} mx={mx} my={my} scroll={scrollYProgress} />)}
      </div>

      <motion.div style={reduce ? undefined : { y: titleY, opacity: titleOpacity, scale: titleScale }} className="relative z-20 mx-auto max-w-5xl px-5 pb-24 pt-32 text-center md:px-10">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
          className="glass mx-auto mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-soft"
        >
          <span className="size-1.5 animate-pulse rounded-full bg-pink" /> {t("auth.tagline")}
        </motion.p>
        <TextReveal
          as="h1"
          key={locale}
          inView={false}
          delay={0.15}
          text={t("landing.title")}
          gradientWords={[t("landing.titleAccent")]}
          className="font-display text-[clamp(3.2rem,9vw,8.5rem)] font-extrabold leading-[0.92] tracking-[-0.05em] text-fg"
        />
        <motion.p
          initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1, delay: 0.75, ease: EASE_OUT }}
          className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-soft md:text-xl"
        >
          {t("landing.subtitle")}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.95, ease: EASE_OUT }}
          className="pointer-events-auto mt-11 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <GlowButton href={signedIn ? "/dashboard" : "/mood"}>
            {t("landingx.explore")} <ArrowRight className="size-4 transition-transform group-hover/glow:translate-x-1" />
          </GlowButton>
          <button
            type="button"
            onClick={() => search?.open()}
            data-cursor="button"
            className="glass inline-flex h-14 items-center gap-3 rounded-full px-6 text-[15px] text-soft transition hover:text-fg"
          >
            <Search className="size-4" /> {t("landingx.searchLike")}
            <kbd className="rounded-md border border-line px-1.5 text-[10px]">/</kbd>
          </button>
        </motion.div>
      </motion.div>

      <motion.a
        href="#worlds"
        aria-label={t("landingx.scrollDown")}
        className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-subtle"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
      >
        {t("landingx.scroll")}
        <ArrowDown className="size-4 animate-bounce" />
      </motion.a>
    </section>
  );
}
