"use client";

/* eslint-disable @next/next/no-img-element -- remote covers from many CDNs */
import Link from "next/link";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Maximize2, Play, Star, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useApi } from "@/hooks/use-api";
import { ItemActions } from "./item-actions";
import { cn } from "@/lib/utils";
import { youtubeUrl } from "@/lib/links";
import { itemHref, type ContentItem } from "@/types/content";
import { useT } from "@/i18n/client";

const PROVIDER_NAME: Record<ContentItem["provider"], string> = { tmdb: "TMDB", deezer: "Deezer", tvmaze: "TVmaze", wikidata: "Wikipedia", gbooks: "Google Books", openlibrary: "Open Library" };
import { EASE_OUT } from "@/components/motion/variants";

interface Detail {
  item: ContentItem;
  related: ContentItem[];
  albums?: ContentItem[];
}

const Ctx = createContext<{ open: (item: ContentItem) => void } | null>(null);

/** Global "expanded card" modal. Any card can call useQuickView().open(item). */
export function QuickViewProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<ContentItem[]>([]);
  const open = useCallback((item: ContentItem) => setStack((s) => [...s.slice(-4), item]), []);
  const current = stack.at(-1) ?? null;
  const value = useMemo(() => ({ open }), [open]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={Boolean(current)} onOpenChange={(o) => !o && setStack([])}>
        <DialogContent showCloseButton={false} className="max-h-[92dvh] w-[min(1040px,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-[28px] border-line bg-surface p-0 sm:max-w-none">
          {current && <QuickViewBody key={current.ref} seed={current} onClose={() => setStack([])} onOpen={open} />}
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
}

export function useQuickView() {
  return useContext(Ctx);
}

function QuickViewBody({ seed, onClose, onOpen }: { seed: ContentItem; onClose: () => void; onOpen: (i: ContentItem) => void }) {
  const { data, loading } = useApi<Detail>(`/api/item?ref=${encodeURIComponent(seed.ref)}`);
  const item = data?.item ?? seed;
  const related = (data?.related?.length ? data.related : (data?.albums ?? [])).filter((r) => r.ref !== item.ref).slice(0, 8);
  const music = item.category === "music";
  const t = useT();
  const facts = [
    item.year && [t("finder.year"), String(item.year)],
    item.genres.length > 0 && [t("radarx.f.genre"), item.genres.slice(0, 3).join(", ")],
    item.subtitle && [item.category === "books" ? t("finder.author") : music ? t("cards.artist") : t("cards.direction"), item.subtitle],
    item.meta?.runtime && [t("detail.facts.duration"), `${item.meta.runtime} min`],
    item.meta?.seasons && [t("detail.facts.seasons"), String(item.meta.seasons)],
    item.meta?.pages && [t("detail.facts.pages"), String(item.meta.pages)],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="grid max-h-[92dvh] overflow-y-auto md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      {/* visual */}
      <div className="relative min-h-[300px] overflow-hidden bg-panel md:min-h-[560px]">
        {(item.backdrop || item.image) && (
          <motion.img
            src={item.backdrop && !music ? item.backdrop : (item.image ?? undefined)}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-2xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/30 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-surface" />
        <div className="relative flex h-full items-center justify-center p-8 md:p-10">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.92, rotate: -2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT }}
            className={cn(
              "relative w-[62%] max-w-[300px] overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)]",
              music ? "aspect-square" : "aspect-[2/3]",
              item.kind === "artist" ? "rounded-full" : "rounded-2xl",
            )}
          >
            {item.image ? <img src={item.image} alt={item.title} className="size-full object-cover" referrerPolicy="no-referrer" /> : <div className="size-full bg-line" />}
          </motion.div>
        </div>
      </div>

      {/* info */}
      <div className="relative flex flex-col gap-6 p-6 md:p-10">
        <button type="button" onClick={onClose} aria-label={t("common.actions.close")} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full border border-line text-soft transition hover:border-violet hover:text-fg">
          <X className="size-4" />
        </button>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }} className="pr-12">
          <p className="eyebrow !text-lavender">{t(`common.categories.${item.category}`)} · {t(`kinds.${item.kind}`)}</p>
          <DialogTitle className="mt-3 font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] text-fg md:text-4xl">{item.title}</DialogTitle>
          {item.subtitle && <p className="mt-2 text-base text-soft">{item.subtitle}</p>}
          {item.rating ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-sm text-fg">
              <Star className="size-3.5 fill-pink text-pink" /> {item.rating.toFixed(1)} <span className="text-subtle">/ 10</span>
            </p>
          ) : null}
        </motion.div>

        <DialogDescription render={<div />} className="text-[15px] leading-relaxed text-soft">
          {loading && !data ? (
            <span className="block space-y-2" aria-busy>
              <span className="block h-3 w-full animate-pulse rounded bg-line" />
              <span className="block h-3 w-5/6 animate-pulse rounded bg-line" />
              <span className="block h-3 w-2/3 animate-pulse rounded bg-line" />
            </span>
          ) : (
            <span className="line-clamp-6 block">{item.description || t("cards.noDescription")}</span>
          )}
        </DialogDescription>

        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line py-5 text-sm">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="eyebrow !text-[10px]">{k}</dt>
                <dd className="mt-1 line-clamp-2 text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <ItemActions item={item} />

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href={itemHref(item)} onClick={onClose} className="inline-flex items-center gap-1.5 font-medium text-fg hover:text-lavender">
            <Maximize2 className="size-4" /> {t("cards.fullPage")}
          </Link>
          {item.externalUrl && (
            <a href={item.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-soft hover:text-fg">
              {t(item.provider === "deezer" ? "detail.listenOn" : item.provider === "wikidata" ? "detail.readOn" : "detail.viewOn", { name: PROVIDER_NAME[item.provider] })} <ArrowUpRight className="size-4" />
            </a>
          )}
          <a href={youtubeUrl(item)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-soft hover:text-fg">
            <Play className="size-4" /> {music ? t("detail.listenOn", { name: "YouTube" }) : item.category === "books" ? t("detail.searchYouTube") : t("cards.trailer")}
          </a>
        </div>

        <AnimatePresence>
          {related.length > 0 && (
            <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-auto">
              <p className="eyebrow mb-3">{t("cards.related")}</p>
              <div className="scrollbar-none -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                {related.map((r, i) => (
                  <motion.button
                    key={r.ref}
                    type="button"
                    onClick={() => onOpen(r)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i, duration: 0.5, ease: EASE_OUT }}
                    className="group w-24 shrink-0 text-left"
                    data-cursor="card"
                    data-cursor-label="OPEN"
                  >
                    <span className={cn("block overflow-hidden bg-panel", r.category === "music" ? "aspect-square" : "aspect-[2/3]", r.kind === "artist" ? "rounded-full" : "rounded-xl")}>
                      {r.image && <img src={r.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition duration-500 group-hover:scale-110" />}
                    </span>
                    <span className="mt-2 line-clamp-2 block text-xs font-medium text-fg">{r.title}</span>
                  </motion.button>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
