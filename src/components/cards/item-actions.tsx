"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, Circle, FolderPlus, Heart, ThumbsDown, ThumbsUp, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useLibrary } from "@/components/providers/library-provider";
import { AddToCollectionDialog } from "@/components/modals/add-to-collection";
import { cn } from "@/lib/utils";
import type { ContentItem, RatingValue } from "@/types/content";

export function FavoriteButton({ item, className, size = "icon" }: { item: ContentItem; className?: string; size?: "icon" | "icon-sm" }) {
  const { favorites, toggleFavorite } = useLibrary();
  const active = favorites.has(item.ref);
  return (
    <Button
      variant="ghost"
      size={size}
      aria-pressed={active}
      aria-label={active ? "Quitar de favoritos" : "Añadir a favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(item);
      }}
      className={cn("rounded-full", className)}
    >
      <motion.span key={String(active)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
        <Heart className={cn("size-4", active && "fill-fg text-fg")} />
      </motion.span>
    </Button>
  );
}

const RATINGS: { value: RatingValue; label: string; icon: typeof Heart }[] = [
  { value: "love", label: "Me encanta", icon: Sparkles },
  { value: "like", label: "Me gusta", icon: ThumbsUp },
  { value: "dislike", label: "No es para mí", icon: ThumbsDown },
];

export function RatingButtons({ item, compact = false }: { item: ContentItem; compact?: boolean }) {
  const { ratings, setRating } = useLibrary();
  const current = ratings.get(item.ref)?.value ?? null;
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Valorar">
      {RATINGS.map(({ value, label, icon: Icon }) => {
        const active = current === value;
        const btn = (
          <button
            type="button"
            aria-pressed={active}
            aria-label={label}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setRating(item, active ? null : value);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border text-xs font-medium transition-all",
              compact ? "size-7 justify-center" : "h-8 px-3",
              active ? "border-fg bg-fg text-canvas" : "border-line bg-panel text-soft hover:border-subtle hover:text-fg",
            )}
          >
            <Icon className="size-3.5" />
            {!compact && label}
          </button>
        );
        return compact ? (
          <Tooltip key={value}>
            <TooltipTrigger render={btn} />
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ) : (
          <span key={value}>{btn}</span>
        );
      })}
    </div>
  );
}

const LIST_LABELS: Record<ContentItem["category"], { queue: string; queued: string; markDone: string; done: string }> = {
  music: { queue: "Por escuchar", queued: "En por escuchar", markDone: "Escuchado", done: "Escuchado ✓" },
  movies: { queue: "Por ver", queued: "En por ver", markDone: "Vista", done: "Vista ✓" },
  series: { queue: "Por ver", queued: "En por ver", markDone: "Vista", done: "Vista ✓" },
  books: { queue: "Por leer", queued: "En por leer", markDone: "Leído", done: "Leído ✓" },
};

export function ItemActions({ item }: { item: ContentItem }) {
  const { favorites, watchlist, completed, toggleFavorite, requireAuth } = useLibrary();
  const [open, setOpen] = useState(false);
  const fav = favorites.has(item.ref);
  const pending = watchlist.has(item.ref);
  const done = completed.has(item.ref);
  const copy = LIST_LABELS[item.category];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={() => toggleFavorite(item)} className="h-10 rounded-full px-5" variant={fav ? "default" : "outline"} aria-pressed={fav}>
          <Heart className={cn(fav && "fill-canvas")} /> {fav ? "En favoritos" : "Favorito"}
        </Button>
        <Button size="lg" onClick={() => toggleFavorite(item, "watchlist")} className="h-10 rounded-full px-5" variant={pending ? "default" : "outline"} aria-pressed={pending}>
          {pending ? <BookmarkCheck /> : <Bookmark />} {pending ? copy.queued : copy.queue}
        </Button>
        <Button size="lg" onClick={() => toggleFavorite(item, "completed")} className="h-10 rounded-full px-5" variant={done ? "default" : "outline"} aria-pressed={done}>
          {done ? <CheckCircle2 /> : <Circle />} {done ? copy.done : copy.markDone}
        </Button>
        <Button size="lg" variant="outline" className="h-10 rounded-full px-5" onClick={() => requireAuth() && setOpen(true)}>
          <FolderPlus /> Colección
        </Button>
      </div>
      <RatingButtons item={item} />
      <AddToCollectionDialog item={item} open={open} onOpenChange={setOpen} />
    </div>
  );
}
