"use client";

/* eslint-disable @next/next/no-img-element -- catalog covers */
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Dices, FolderPlus, Shuffle } from "lucide-react";
import { useQuickView } from "@/components/cards/quick-view";
import { FavoriteButton } from "@/components/cards/item-actions";
import { TierBadge } from "@/components/cards/content-card";
import { Aurora, Particles } from "@/components/motion/backgrounds";
import { TextReveal } from "@/components/motion/text-reveal";
import { GlowButton } from "@/components/motion/glow-button";
import { EASE_OUT } from "@/components/motion/variants";
import { Chip } from "@/components/layout/primitives";
import { ErrorState } from "@/components/layout/states";
import type { Theme } from "@/lib/recommendations/taxonomy";
import { useI18n } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";
import { AddToCollectionDialog } from "@/components/modals/add-to-collection";
import type { Category } from "@/types/content";
import { cn } from "@/lib/utils";
import type { Recommendation } from "@/types/content";

interface SurpriseResponse { themes: Theme[]; picks: Recommendation[]; errors: string[] }

/**
 * "Surprise me": the deck shuffles while /api/surprise answers (real catalog data, ranked against
 * the user's taste and never repeating saved or dismissed items), then the cards deal out one by one.
 */
export function SurpriseRoulette() {
  const reduce = useReducedMotion();
  const { t, locale } = useI18n();
  const labels = useLabels();
  const [category, setCategory] = useState<Category | null>(null);
  const [state, setState] = useState<"idle" | "spinning" | "done" | "error">("idle");
  const [data, setData] = useState<SurpriseResponse | null>(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);

  async function spin() {
    setState("spinning");
    setError("");
    const started = Date.now();
    try {
      const res = await fetch(`/api/surprise?lang=${locale}${category ? `&category=${category}` : ""}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.code ?? "request_failed");
      // Let the shuffle play for at least a moment so the reveal feels earned.
      const wait = reduce ? 0 : Math.max(0, 1600 - (Date.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      setData(json);
      setRound((r) => r + 1);
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "request_failed");
      setState("error");
    }
  }

  return (
    <div className="space-y-12">
      <header className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-16 text-center md:px-14 md:py-20">
        <Aurora intensity={0.5} />
        <Particles count={24} />
        <div className="relative">
          <p className="eyebrow !text-lavender">{t("nav.surprise")}</p>
          <TextReveal key={locale} as="h1" inView={false} text={t("surprisex.title")} gradientWords={[t("surprisex.accent")]} className="mx-auto mt-4 max-w-4xl font-display text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] text-fg md:text-7xl" />
          <p className="mx-auto mt-5 max-w-xl text-soft">
            {t("surprisex.lead")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={t("surprisex.choose")}>
            {([null, "music", "movies", "series", "books"] as const).map((c) => (
              <Chip key={c ?? "all"} active={category === c} onClick={() => setCategory(c)}>{c ? labels.category(c) : t("surprisex.all")}</Chip>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <GlowButton size="lg" onClick={spin} disabled={state === "spinning"}>
              {state === "spinning" ? <Shuffle className="size-5 animate-spin" /> : <Dices className="size-5" />}
              {state === "spinning" ? t("surprisex.shuffling") : round ? t("surprisex.again") : t("surprisex.spin")}
            </GlowButton>
          </div>
          {data && state === "done" && data.themes.length > 0 && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 text-sm text-soft">
              {t("surprisex.combo")} <span className="text-fg">{data.themes.map((x) => labels.theme(x)).join(" × ")}</span>
            </motion.p>
          )}
        </div>
      </header>

      {state === "error" && <ErrorState message={error} onRetry={spin} />}

      <div className="relative min-h-[420px]">
        <AnimatePresence mode="wait">
          {state === "spinning" && <Deck key="deck" />}
          {state === "done" && data && (
            <motion.div key={`round-${round}`} className="grid grid-cols-2 gap-5 lg:grid-cols-4" exit={{ opacity: 0, y: -20 }}>
              {data.picks.map((rec, i) => (
                <DealtCard key={rec.item.ref} rec={rec} index={i} />
              ))}
              {!data.picks.length && <p className="col-span-full text-center text-soft">{t("surprisex.empty")}</p>}
            </motion.div>
          )}
          {state === "idle" && (
            <motion.div key="idle" exit={{ opacity: 0 }} className="flex justify-center pt-6">
              <IdleStack />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const BACKS = ["from-violet to-pink", "from-lavender to-violet", "from-pink to-iris", "from-iris to-lavender"];

function CardBack({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-[2/3] w-40 overflow-hidden rounded-2xl border border-veil-20 bg-gradient-to-br shadow-2xl shadow-black/50 md:w-48", className)}>
      <div className="absolute inset-2 rounded-xl border border-veil-20" />
      <span className="absolute inset-0 grid place-items-center font-display text-3xl font-extrabold tracking-[-0.06em] text-white/90">M</span>
    </div>
  );
}

function IdleStack() {
  return (
    <div className="relative h-[300px] w-48">
      {BACKS.map((b, i) => (
        <motion.div key={b} className="absolute left-0 top-0" style={{ rotate: (i - 1.5) * 6, x: (i - 1.5) * 10 }} animate={{ y: [0, -6, 0] }} transition={{ duration: 3, delay: i * 0.2, repeat: Infinity }}>
          <CardBack className={BACKS[i]} />
        </motion.div>
      ))}
    </div>
  );
}

function Deck() {
  return (
    <motion.div className="flex justify-center pt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.9 }} aria-live="polite" aria-label="Barajando">
      <div className="relative h-[300px] w-48">
        {BACKS.map((b, i) => (
          <motion.div
            key={b}
            className="absolute left-0 top-0"
            animate={{ x: [0, i % 2 ? 120 : -120, 0], rotate: [0, i % 2 ? 14 : -14, 0], zIndex: [i, 4 - i, i] }}
            transition={{ duration: 0.55, delay: i * 0.08, repeat: Infinity, ease: "easeInOut" }}
          >
            <CardBack className={b} />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function DealtCard({ rec, index }: { rec: Recommendation; index: number }) {
  const qv = useQuickView();
  const labels = useLabels();
  const item = rec.item;
  return (
    <motion.article
      initial={{ opacity: 0, y: 80, rotateY: 180, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
      transition={{ duration: 0.9, delay: index * 0.15, ease: EASE_OUT }}
      style={{ transformPerspective: 1000 }}
      className="group flex flex-col"
    >
      <button type="button" onClick={() => qv?.open(item)} data-cursor="card" data-cursor-label="VIEW DETAILS" className="relative overflow-hidden rounded-2xl bg-line text-left">
        <div className={cn("relative", item.category === "music" ? "aspect-square" : "aspect-[2/3]")}>
          {item.image && <img src={item.image} alt={item.title} className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" referrerPolicy="no-referrer" />}
          <span className="absolute left-3 top-3 rounded-full bg-canvas/70 px-2.5 py-1 text-[11px] font-medium text-fg backdrop-blur">{labels.kind(item.kind)}</span>
        </div>
      </button>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="line-clamp-1 font-heading font-bold text-fg">{item.title}</p>
          {item.subtitle && <p className="line-clamp-1 text-sm text-soft">{item.subtitle}</p>}
          {rec.tier && <TierBadge tier={rec.tier} className="mt-2" />}
        </div>
        <div className="flex shrink-0 items-center">
          <CollectButton item={item} />
          <FavoriteButton item={item} />
        </div>
      </div>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-subtle">{rec.explanation}</p>
    </motion.article>
  );
}

function CollectButton({ item }: { item: Recommendation["item"] }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t("common.actions.addToCollection")} title={t("common.actions.addToCollection")} className="grid size-9 place-items-center rounded-full text-soft transition hover:bg-veil-5 hover:text-fg">
        <FolderPlus className="size-4" />
      </button>
      <AddToCollectionDialog item={item} open={open} onOpenChange={setOpen} />
    </>
  );
}
