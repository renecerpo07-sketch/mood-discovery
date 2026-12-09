"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Star } from "lucide-react";
import { Cover } from "@/components/layout/primitives";
import { FavoriteButton, RatingButtons } from "./item-actions";
import { AiExplain } from "./ai-explain";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL, itemHref, TIER_LABEL, type ContentItem, type Recommendation } from "@/types/content";

const KIND_LABEL: Record<ContentItem["kind"], string> = {
  track: "Canción", album: "Álbum", artist: "Artista", movie: "Película", tv: "Serie", book: "Libro",
};

export function aspectFor(item: Pick<ContentItem, "category">) {
  return item.category === "music" ? "aspect-square" : "aspect-[2/3]";
}

export function ContentCard({ item, className, showCategory, onOpen, index = 0 }: { item: ContentItem; className?: string; showCategory?: boolean; onOpen?: () => void; index?: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index, 10) * 0.035, ease: [0.22, 1, 0.36, 1] }}
      className={cn("group relative", className)}
    >
      <Link href={itemHref(item)} onClick={onOpen} className="block focus-visible:outline-none">
        <Cover src={item.image} alt={item.title} category={item.category} className={cn("shadow-[0_1px_2px_rgba(41,40,36,0.06)] ring-1 ring-charcoal/5 transition-shadow duration-500 group-hover:shadow-[0_18px_40px_-18px_rgba(41,40,36,0.45)]", aspectFor(item), item.kind === "artist" && "rounded-full")} rounded={item.kind === "artist" ? "rounded-full" : "rounded-xl"} />
        <div className="mt-3 space-y-0.5 pr-8">
          <p className="eyebrow !text-[10px]">{showCategory ? CATEGORY_LABEL[item.category] : KIND_LABEL[item.kind]}{item.year ? ` · ${item.year}` : ""}</p>
          <h3 className="line-clamp-2 font-heading text-[15px] font-bold leading-snug text-charcoal">{item.title}</h3>
          {item.subtitle && <p className="line-clamp-1 text-[13px] text-mocha">{item.subtitle}</p>}
          {item.rating ? (
            <p className="flex items-center gap-1 pt-0.5 text-xs text-taupe">
              <Star className="size-3 fill-taupe" /> {item.rating.toFixed(1)}
            </p>
          ) : null}
        </div>
      </Link>
      <FavoriteButton item={item} size="icon-sm" className="absolute bottom-[3.1rem] right-0 bg-transparent text-mocha hover:bg-sand/60" />
    </motion.article>
  );
}

const TIER_STYLE: Record<Recommendation["tier"], string> = {
  "very-close": "bg-charcoal text-ivory",
  similar: "bg-mocha text-ivory",
  related: "bg-sand text-charcoal",
  unexpected: "border border-dashed border-mocha text-mocha bg-paper",
};

export function TierBadge({ tier, className }: { tier: Recommendation["tier"]; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold tracking-wide", TIER_STYLE[tier], className)}>{TIER_LABEL[tier]}</span>;
}

export function RecommendationCard({ rec, index = 0, onOpen, seedRef }: { rec: Recommendation; index?: number; onOpen?: (rec: Recommendation) => void; seedRef?: string }) {
  const { item } = rec;
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 12) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="group flex gap-4 rounded-2xl border border-sand/80 bg-paper p-3 transition-colors hover:border-taupe/60"
    >
      <Link href={itemHref(item)} onClick={() => onOpen?.(rec)} className="w-24 shrink-0 sm:w-28">
        <Cover src={item.image} alt={item.title} category={item.category} className={aspectFor(item)} rounded={item.kind === "artist" ? "rounded-full" : "rounded-lg"} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <TierBadge tier={rec.tier} />
          <span className="text-[11px] tabular-nums text-taupe" title="Puntuación de similitud">{Math.round(rec.score * 100)}%</span>
        </div>
        <Link href={itemHref(item)} onClick={() => onOpen?.(rec)} className="mt-2">
          <p className="eyebrow !text-[10px]">{CATEGORY_LABEL[item.category]}{item.year ? ` · ${item.year}` : ""}</p>
          <h3 className="line-clamp-1 font-heading text-[15px] font-bold text-charcoal group-hover:underline group-hover:decoration-sand group-hover:underline-offset-4">{item.title}</h3>
          {item.subtitle && <p className="line-clamp-1 text-[13px] text-mocha">{item.subtitle}</p>}
        </Link>
        <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-mocha">{rec.explanation}</p>
        {seedRef && <AiExplain seedRef={seedRef} candidateRef={item.ref} />}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <RatingButtons item={item} compact />
          <FavoriteButton item={item} size="icon-sm" />
        </div>
      </div>
    </motion.article>
  );
}
