"use client";

/* eslint-disable @next/next/no-img-element -- photos come from Pexels / Openverse CDNs with explicit attribution */
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bookmark, BookmarkCheck, ExternalLink, Play } from "lucide-react";
import { useT } from "@/i18n/client";
import { useSavedImages } from "@/hooks/use-saved-images";
import type { Photo } from "@/lib/providers/photos";
import { cn } from "@/lib/utils";

export type PhotoDTO = Photo;

/** One real photograph with its author, source and licence. Never used as a cover or poster. */
export function PhotoCard({ photo, aesthetic, index = 0 }: { photo: PhotoDTO; aesthetic?: string; index?: number }) {
  const t = useT();
  const reduce = useReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  const saved = useSavedImages();
  const isSaved = saved.isSaved(photo.provider, photo.id);
  const ratio = photo.width && photo.height ? `${photo.width} / ${photo.height}` : "4 / 5";
  if (broken) return null;

  return (
    <motion.figure
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: Math.min(index, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-line bg-panel"
    >
      <div className="relative w-full" style={{ aspectRatio: ratio, backgroundColor: photo.avgColor ?? undefined }}>
        {!loaded && <span className="absolute inset-0 animate-pulse bg-line/60" aria-hidden />}
        {photo.video ? (
          <video
            src={photo.video.url}
            poster={photo.video.poster}
            muted
            loop
            playsInline
            preload="none"
            onMouseEnter={(e) => !reduce && e.currentTarget.play().catch(() => {})}
            onMouseLeave={(e) => e.currentTarget.pause()}
            onLoadedData={() => setLoaded(true)}
            className="absolute inset-0 size-full object-cover"
            aria-label={photo.alt || t("inspiration.videoBy", { name: photo.photographer ?? "—" })}
          />
        ) : (
          <img
            src={photo.thumb}
            alt={photo.alt || t("inspiration.photoBy", { name: photo.photographer ?? "—" })}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setBroken(true)}
            className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.03]"
          />
        )}
        {photo.video && !loaded && <Play className="absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-white/80" aria-hidden />}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0 opacity-80 transition group-hover:opacity-100" />
        <button
          type="button"
          onClick={() =>
            saved.toggle({
              provider: photo.provider,
              external_id: photo.id,
              image_url: photo.src,
              thumb_url: photo.thumb,
              page_url: photo.pageUrl,
              alt: photo.alt?.slice(0, 400) || null,
              photographer: photo.photographer?.slice(0, 200) ?? null,
              photographer_url: photo.photographerUrl,
              license: photo.license?.slice(0, 80) ?? null,
              aesthetic: aesthetic ?? null,
              avg_color: photo.avgColor && /^#[0-9a-f]{6}$/i.test(photo.avgColor) ? photo.avgColor : null,
              width: photo.width,
              height: photo.height,
            })
          }
          aria-pressed={isSaved}
          aria-label={isSaved ? t("inspiration.unsave") : t("inspiration.save")}
          className={cn(
            "absolute right-3 top-3 grid size-10 place-items-center rounded-full border backdrop-blur-md transition",
            isSaved ? "border-transparent bg-violet text-on-tone" : "border-white/30 bg-black/35 text-white opacity-100 hover:bg-black/55 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100",
          )}
        >
          {isSaved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
        </button>
      </div>
      <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-[11px] leading-tight text-white/90">
        <span className="min-w-0">
          {photo.photographerUrl ? (
            <a href={photo.photographerUrl} target="_blank" rel="noreferrer" className="block truncate font-semibold text-white hover:underline">
              {photo.photographer ?? t("inspiration.unknownAuthor")}
            </a>
          ) : (
            <span className="block truncate font-semibold text-white">{photo.photographer ?? t("inspiration.unknownAuthor")}</span>
          )}
          <span className="block truncate text-white/70">
            {photo.provider === "pexels" ? "Pexels" : "Openverse"}
            {photo.license ? " · " : ""}
            {photo.license && photo.licenseUrl ? (
              <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="hover:underline">{photo.license}</a>
            ) : (
              photo.license
            )}
          </span>
        </span>
        {photo.pageUrl && (
          <a href={photo.pageUrl} target="_blank" rel="noreferrer" aria-label={t("inspiration.original")} className="grid size-8 shrink-0 place-items-center rounded-full bg-black/35 text-white backdrop-blur hover:bg-black/55">
            <ExternalLink className="size-3.5" />
          </a>
        )}
      </figcaption>
    </motion.figure>
  );
}

export function PhotoMasonry({ children }: { children: React.ReactNode }) {
  return <div className="columns-2 gap-4 md:columns-3 xl:columns-4">{children}</div>;
}

export function PhotoSkeleton({ count = 12 }: { count?: number }) {
  const heights = ["aspect-[4/5]", "aspect-square", "aspect-[3/4]", "aspect-[4/3]"];
  return (
    <div className="columns-2 gap-4 md:columns-3 xl:columns-4" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn("mb-4 animate-pulse break-inside-avoid rounded-2xl bg-line/60", heights[i % heights.length])} />
      ))}
    </div>
  );
}
