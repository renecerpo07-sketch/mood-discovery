"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ExternalLink, Images, Search, X } from "lucide-react";
import { useApi, api } from "@/hooks/use-api";
import { useI18n } from "@/i18n/client";
import { ErrorState } from "@/components/layout/states";
import { Chip, EmptyState } from "@/components/layout/primitives";
import { PhotoCard, PhotoMasonry, PhotoSkeleton, type PhotoDTO } from "@/components/inspiration/photo-card";
import { AESTHETICS, cosmosUrl, INSPIRATION_COLLECTIONS, PHOTO_COLORS } from "@/lib/inspiration";
import { MOODS } from "@/lib/recommendations/moods";
import { cn } from "@/lib/utils";

interface PhotoResponse { items: PhotoDTO[]; page: number; hasMore: boolean; provider: "pexels" | "openverse"; query: string; configured: "pexels" | "openverse" }

export function Inspiration() {
  const { t } = useI18n();
  const router = useRouter();
  const sp = useSearchParams();
  const collection = sp.get("c") ?? (sp.get("q") || sp.get("mood") || sp.get("aesthetic") ? null : INSPIRATION_COLLECTIONS[0].id);
  const q = sp.get("q") ?? "";
  const mood = sp.get("mood");
  const aesthetic = sp.get("aesthetic");
  const color = sp.get("color");
  const orientation = sp.get("o");
  const media = sp.get("media") === "video" ? "video" : "photo";

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.replace(`/inspiration?${next.toString()}`, { scroll: false });
  };

  const url = useMemo(() => {
    const u = new URLSearchParams();
    if (collection) u.set("collection", collection);
    if (q) u.set("q", q);
    if (mood) u.set("mood", mood);
    if (aesthetic) u.set("aesthetic", aesthetic);
    if (color) u.set("color", color);
    if (orientation) u.set("orientation", orientation);
    if (media === "video") u.set("media", "video");
    return `/api/inspiration?${u.toString()}`;
  }, [collection, q, mood, aesthetic, color, orientation, media]);

  const { data, error, loading, retry } = useApi<PhotoResponse>(url);
  const [more, setMore] = useState<{ key: string; items: PhotoDTO[]; page: number; hasMore: boolean } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const extra = more?.key === url ? more : null;
  const items = [...(data?.items ?? []), ...(extra?.items ?? [])];
  const hasMore = extra ? extra.hasMore : Boolean(data?.hasMore);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const page = (extra?.page ?? data?.page ?? 1) + 1;
      const r = await api<PhotoResponse>(`${url}&page=${page}`);
      setMore({ key: url, items: [...(extra?.items ?? []), ...r.items], page: r.page, hasMore: r.hasMore });
    } finally {
      setLoadingMore(false);
    }
  };

  const cosmosQuery = q || (collection ? t(`inspiration.collections.${collection}.name`) : "") || (mood ? MOODS.find((m) => m.id === mood)?.photo : "") || "cinematic";
  const activeCollection = INSPIRATION_COLLECTIONS.find((c) => c.id === collection);

  return (
    <div className="space-y-10">
      <SearchForm key={q} q={q} onSearch={(v) => set({ q: v || null, c: v ? null : collection })} />

      {/* Curated collections */}
      <section aria-labelledby="collections">
        <h2 id="collections" className="eyebrow mb-4">{t("inspiration.curated")}</h2>
        <div className="scrollbar-none -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:px-0 xl:grid-cols-6">
          {INSPIRATION_COLLECTIONS.map((c) => {
            const active = collection === c.id && !q;
            return (
              <motion.button
                key={c.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => set({ c: c.id, q: null, mood: null, aesthetic: null })}
                aria-pressed={active}
                className={cn("relative h-24 w-44 shrink-0 overflow-hidden rounded-2xl border p-3 text-left transition md:w-auto", active ? "border-violet" : "border-line hover:border-veil-20")}
              >
                <span aria-hidden className="absolute inset-0 opacity-80" style={{ background: `linear-gradient(135deg, ${c.colors[0]}, ${c.colors[1]})` }} />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <span className="relative flex h-full items-end font-heading text-sm font-bold leading-tight text-white">{t(`inspiration.collections.${c.id}.name`)}</span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-4" aria-label={t("inspiration.filters")}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium uppercase tracking-[0.14em] text-subtle">{t("inspiration.byMood")}</span>
          {MOODS.slice(0, 14).map((m) => (
            <Chip key={m.id} active={mood === m.id} onClick={() => set({ mood: mood === m.id ? null : m.id, c: null })}>
              <span aria-hidden className="size-2 rounded-full" style={{ background: `linear-gradient(135deg, ${m.colors[0]}, ${m.colors[1]})` }} />
              {t(`moods.${m.id}.name`)}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium uppercase tracking-[0.14em] text-subtle">{t("inspiration.aesthetic")}</span>
          {AESTHETICS.map((a) => (
            <Chip key={a.id} active={aesthetic === a.id} onClick={() => set({ aesthetic: aesthetic === a.id ? null : a.id })}>
              {t(`inspiration.aesthetics.${a.id}`)}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="mr-1 text-xs font-medium uppercase tracking-[0.14em] text-subtle">{t("inspiration.color")}</span>
          {PHOTO_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => set({ color: color === c.id ? null : c.id })}
              aria-pressed={color === c.id}
              aria-label={t(`inspiration.colors.${c.id}`)}
              title={t(`inspiration.colors.${c.id}`)}
              className={cn("size-7 rounded-full border border-line transition hover:scale-110", color === c.id && "ring-2 ring-violet ring-offset-2 ring-offset-canvas")}
              style={{ background: c.hex }}
            />
          ))}
          <span className="mx-2 hidden h-5 w-px bg-line sm:block" />
          {(["landscape", "portrait", "square"] as const).map((o) => (
            <Chip key={o} active={orientation === o} onClick={() => set({ o: orientation === o ? null : o })}>{t(`inspiration.orientation.${o}`)}</Chip>
          ))}
          {data?.configured === "pexels" && (
            <Chip active={media === "video"} onClick={() => set({ media: media === "video" ? null : "video" })}>{t("inspiration.videos")}</Chip>
          )}
        </div>
      </section>

      {/* Heading for current selection */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{data ? (data.provider === "pexels" ? t("inspiration.sourcePexels") : t("inspiration.sourceOpenverse")) : " "}</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em] text-fg md:text-4xl">
            {q ? `“${q}”` : activeCollection ? t(`inspiration.collections.${activeCollection.id}.name`) : mood ? t(`moods.${mood}.name`) : t("inspiration.results")}
          </h2>
          {activeCollection && !q && <p className="mt-2 max-w-xl text-soft">{t(`inspiration.collections.${activeCollection.id}.line`)}</p>}
        </div>
        <a href={cosmosUrl(cosmosQuery)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm text-fg transition hover:border-violet">
          {t("inspiration.cosmos")} <ExternalLink className="size-3.5" />
        </a>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={retry} />
      ) : loading && !data ? (
        <PhotoSkeleton />
      ) : items.length === 0 ? (
        <EmptyState icon={Images} title={t("inspiration.emptyTitle")} text={t("inspiration.emptyText")} />
      ) : (
        <>
          <PhotoMasonry>
            {items.map((p, i) => (
              <PhotoCard key={`${p.provider}:${p.id}`} photo={p} index={i} aesthetic={aesthetic ?? collection ?? mood ?? undefined} />
            ))}
          </PhotoMasonry>
          {hasMore && (
            <div className="flex justify-center">
              <button type="button" onClick={loadMore} disabled={loadingMore} className="h-11 rounded-full border border-line px-6 text-sm text-fg transition hover:border-violet disabled:opacity-50">
                {loadingMore ? t("common.state.loading") : t("common.actions.loadMore")}
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-xs leading-relaxed text-subtle">{data?.configured === "openverse" ? t("inspiration.noteOpenverse") : t("inspiration.notePexels")}</p>
    </div>
  );
}

function SearchForm({ q, onSearch }: { q: string; onSearch: (v: string) => void }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(q);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(draft.trim());
      }}
      className="flex flex-col gap-3 sm:flex-row"
      role="search"
    >
      <label className="flex h-12 flex-1 items-center gap-3 rounded-full border border-line bg-panel px-5 focus-within:border-violet">
        <Search className="size-4 text-subtle" />
        <span className="sr-only">{t("inspiration.searchLabel")}</span>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("inspiration.searchPlaceholder")} maxLength={80} className="h-full flex-1 bg-transparent text-fg outline-none placeholder:text-subtle" />
        {draft && (
          <button type="button" onClick={() => { setDraft(""); onSearch(""); }} aria-label={t("common.actions.close")} className="text-subtle hover:text-fg">
            <X className="size-4" />
          </button>
        )}
      </label>
      <button type="submit" className="h-12 rounded-full bg-fg px-6 text-sm font-semibold text-canvas transition hover:bg-lavender">{t("common.search.label")}</button>
    </form>
  );
}
