"use client";

/* eslint-disable @next/next/no-img-element -- remote covers from many CDNs; plain lazy <img> keeps them quota-free */
import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, Heart, Star, Tv } from "lucide-react";
import { FavoriteButton, RatingButtons } from "./item-actions";
import { AiExplain } from "./ai-explain";
import { KeyIdeas, SemanticInsight, SemanticTags } from "./semantic-insight";
import { useQuickView } from "./quick-view";
import { TiltCard } from "@/components/motion/interactive";
import { EASE_OUT } from "@/components/motion/variants";
import { CATEGORY_ICON } from "@/components/layout/primitives";
import { useLibrary } from "@/components/providers/library-provider";
import { cn } from "@/lib/utils";
import { itemHref, type ContentItem, type Recommendation } from "@/types/content";
import { useT } from "@/i18n/client";

export function aspectFor(item: Pick<ContentItem, "category">) {
  return item.category === "music" ? "aspect-square" : "aspect-[2/3]";
}

const CURSOR_LABEL: Record<ContentItem["kind"], string> = {
  track: "LISTEN", album: "EXPLORE", artist: "DISCOVER", movie: "VIEW DETAILS", tv: "VIEW DETAILS", book: "OPEN",
};

/** Opens the quick view on a plain click; modified clicks (new tab, etc.) keep the real link. */
function useOpenHandler(item: ContentItem, onOpen?: () => void, disabled?: boolean) {
  const qv = useQuickView();
  return (e: React.MouseEvent) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    onOpen?.();
    if (!qv || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    qv.open(item);
  };
}

/** Cover art with kind-specific details: vinyl for tracks, stacked sleeves for albums, a spine for books… */
function CoverArt({ item, priority }: { item: ContentItem; priority?: boolean }) {
  const Icon = CATEGORY_ICON[item.category];
  const round = item.kind === "artist";
  return (
    <div className={cn("relative", aspectFor(item))}>
      {item.kind === "album" && (
        <>
          <span aria-hidden className="absolute inset-0 translate-x-2 -translate-y-2 rounded-2xl bg-line/70 transition-transform duration-500 group-hover:translate-x-3 group-hover:-translate-y-3" />
          <span aria-hidden className="absolute inset-0 translate-x-1 -translate-y-1 rounded-2xl bg-panel transition-transform duration-500 group-hover:translate-x-1.5 group-hover:-translate-y-1.5" />
        </>
      )}
      {item.kind === "track" && (
        <span aria-hidden className="absolute inset-y-[6%] right-0 aspect-square rounded-full bg-[radial-gradient(circle,#2a2a35_0_14%,#111113_15%_17%,#19191d_18%_100%)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] transition-transform duration-700 ease-out group-hover:translate-x-[22%] group-hover:rotate-[160deg]">
          <span className="absolute inset-[38%] rounded-full bg-mood-gradient opacity-80" />
        </span>
      )}
      <div
        className={cn(
          "absolute inset-0 overflow-hidden bg-panel ring-1 ring-white/[0.06]",
          round ? "rounded-full" : "rounded-2xl",
          round && "transition-shadow duration-500 group-hover:shadow-[0_0_0_2px_var(--mood-canvas),0_0_0_4px_var(--tone)]",
        )}
      >
        {item.image ? (
          <img
            src={item.image}
            alt={item.title}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 size-full scale-[1.02] object-cover transition-[transform,filter] duration-[900ms] ease-out group-hover:scale-[1.1] group-hover:saturate-[1.15]"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(160deg,var(--mood-panel),var(--mood-surface))] p-3 text-center">
            <Icon className="size-6 text-lavender/70" strokeWidth={1.3} />
            <span className="line-clamp-3 font-heading text-xs font-semibold text-soft">{item.title}</span>
          </div>
        )}
        {item.kind === "book" && (
          <>
            <span aria-hidden className="absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
            <span aria-hidden className="absolute inset-y-0 left-[7%] w-px bg-veil-10" />
          </>
        )}
        {!round && <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0 opacity-60 transition-opacity duration-500 group-hover:opacity-90" />}
      </div>
    </div>
  );
}

export function ContentCard({
  item,
  className,
  showCategory,
  onOpen,
  index = 0,
  selected,
  disabled,
  priority,
}: {
  item: ContentItem;
  className?: string;
  showCategory?: boolean;
  onOpen?: () => void;
  index?: number;
  selected?: boolean;
  disabled?: boolean;
  priority?: boolean;
}) {
  const reduce = useReducedMotion();
  const t = useT();
  const { favorites, watchlist, completed } = useLibrary();
  const saved = favorites.has(item.ref);
  const done = completed.has(item.ref);
  const queued = watchlist.has(item.ref);
  const handle = useOpenHandler(item, onOpen, disabled);
  const round = item.kind === "artist";

  return (
    <motion.article
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, delay: Math.min(index % 12, 10) * 0.045, ease: EASE_OUT }}
      className={cn("group relative", disabled && "pointer-events-none opacity-40 grayscale", className)}
      aria-disabled={disabled || undefined}
    >
      <Link
        href={itemHref(item)}
        onClick={handle}
        data-cursor="card"
        data-cursor-label={CURSOR_LABEL[item.kind]}
        aria-label={`${item.title}${item.subtitle ? `, ${item.subtitle}` : ""} — ${t(`kinds.${item.kind}`)}`}
        className={cn(
          "block rounded-2xl outline-none transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-4 focus-visible:ring-offset-canvas",
          round && "rounded-full",
          selected && "ring-2 ring-violet ring-offset-4 ring-offset-canvas",
        )}
      >
        <TiltCard className={cn(round ? "rounded-full" : "rounded-2xl", item.kind === "track" && "mr-[14%]")} max={round ? 5 : 9}>
          <CoverArt item={item} priority={priority} />
          <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex items-start justify-between gap-2" style={{ transform: "translateZ(30px)" }}>
            {item.rating ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-fg backdrop-blur">
                <Star className="size-3 fill-pink text-pink" /> {item.rating.toFixed(1)}
              </span>
            ) : item.kind === "tv" && item.meta?.seasons ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-fg backdrop-blur">
                <Tv className="size-3" /> {item.meta.seasons} temp.
              </span>
            ) : (
              <span />
            )}
            <span className="flex gap-1">
              {done && (
                <span className="flex size-6 items-center justify-center rounded-full bg-emerald-400/90 text-on-tone" title={t("collection.tabs.completed")}>
                  <Check className="size-3.5" />
                </span>
              )}
              {saved && (
                <span className="flex size-6 items-center justify-center rounded-full bg-mood-gradient text-on-tone" title={t("actions.inFavorites")}>
                  <Heart className="size-3 fill-canvas" />
                </span>
              )}
            </span>
          </div>
        </TiltCard>
        <div className={cn("mt-3.5 space-y-1 pr-9", round && "pr-0 text-center")}>
          <p className="eyebrow !text-[10px]">
            {showCategory ? t(`common.categories.${item.category}`) : t(`kinds.${item.kind}`)}
            {item.year ? ` · ${item.year}` : ""}
            {queued && <span className="text-lavender"> · {t(`actions.list.${item.category === "series" ? "movies" : item.category}.queue`)}</span>}
          </p>
          <h3 className="line-clamp-2 font-heading text-[15px] font-bold leading-snug text-fg transition-colors group-hover:text-lavender">{item.title}</h3>
          {item.subtitle && <p className="line-clamp-1 text-[13px] text-soft">{item.subtitle}</p>}
        </div>
      </Link>
      {!round && <FavoriteButton item={item} size="icon-sm" className="absolute bottom-[2.6rem] right-0 text-soft hover:bg-panel hover:text-pink" />}
    </motion.article>
  );
}

/** Loading placeholder that matches the card silhouette. */
export function CardSkeleton({ category = "movies" }: { category?: ContentItem["category"] }) {
  return (
    <div className="space-y-3" aria-hidden>
      <div className={cn("relative overflow-hidden rounded-2xl bg-panel", aspectFor({ category }))}>
        <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/[0.04] to-transparent" />
      </div>
      <div className="h-3 w-3/4 rounded bg-panel" />
      <div className="h-3 w-1/2 rounded bg-panel/70" />
    </div>
  );
}

const TIER_STYLE: Record<Recommendation["tier"], string> = {
  "very-close": "bg-mood-gradient text-on-tone",
  similar: "bg-violet/20 text-lavender ring-1 ring-violet/40",
  related: "bg-panel text-soft ring-1 ring-line",
  unexpected: "border border-dashed border-pink/60 text-pink",
};

export function TierBadge({ tier, className }: { tier: Recommendation["tier"]; className?: string }) {
  const t = useT();
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold tracking-wide", TIER_STYLE[tier], className)}>{t(`tiers.${tier}`)}</span>;
}

export function RecommendationCard({ rec, index = 0, onOpen, seedRef }: { rec: Recommendation; index?: number; onOpen?: (rec: Recommendation) => void; seedRef?: string }) {
  const { item } = rec;
  const t = useT();
  const handle = useOpenHandler(item, () => onOpen?.(rec));
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay: Math.min(index, 12) * 0.05, ease: EASE_OUT }}
      className="group relative flex gap-4 overflow-hidden rounded-3xl border border-line bg-panel/70 p-3 transition-colors duration-500 hover:border-violet/50 hover:bg-panel"
    >
      <span aria-hidden className="pointer-events-none absolute -right-20 -top-20 size-48 rounded-full bg-violet/20 opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100" />
      <Link href={itemHref(item)} onClick={handle} data-cursor="card" data-cursor-label="VIEW DETAILS" className="w-24 shrink-0 sm:w-28">
        <TiltCard className={item.kind === "artist" ? "rounded-full" : "rounded-xl"} max={7}>
          <div className={cn("relative overflow-hidden bg-line", aspectFor(item), item.kind === "artist" ? "rounded-full" : "rounded-xl")}>
            {item.image && <img src={item.image} alt={item.title} loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110" />}
          </div>
        </TiltCard>
      </Link>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <TierBadge tier={rec.tier} />
          <span className="text-[11px] tabular-nums text-subtle" title={t("cards.similarity")}>{Math.round(rec.score * 100)}%</span>
        </div>
        <Link href={itemHref(item)} onClick={handle} className="mt-2">
          <p className="eyebrow !text-[10px]">{t(`common.categories.${item.category}`)}{item.year ? ` · ${item.year}` : ""}</p>
          <h3 className="line-clamp-1 font-heading text-[15px] font-bold text-fg transition-colors group-hover:text-lavender">{item.title}</h3>
          {item.subtitle && <p className="line-clamp-1 text-[13px] text-soft">{item.subtitle}</p>}
        </Link>
        <KeyIdeas ideas={rec.sem?.keyIdeas} />
        <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-soft">{rec.explanation}</p>
        <SemanticTags rec={rec} />
        <SemanticInsight rec={rec} seedRef={seedRef} onDismiss={() => setDismissed(true)} />
        {seedRef && <AiExplain seedRef={seedRef} candidateRef={item.ref} />}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <RatingButtons item={item} compact />
          <FavoriteButton item={item} size="icon-sm" />
        </div>
      </div>
    </motion.article>
  );
}
