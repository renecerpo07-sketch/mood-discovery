/* eslint-disable @next/next/no-img-element -- provider images (see primitives.tsx) */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight, GitCompareArrows, Orbit, Star } from "lucide-react";
import { getItem, type ItemDetail } from "@/lib/services/catalog";
import { ProviderError } from "@/lib/api/http";
import { parseRef, itemHref, type Category, type ContentItem } from "@/types/content";
import { Cover, ErrorState, SectionHeader } from "./primitives";
import { ItemActions } from "@/components/cards/item-actions";
import { SimilarSection } from "@/components/carousels/similar-section";
import { Rail } from "@/components/carousels/rail";
import { Button } from "@/components/ui/button";
import { PreviewPlayer } from "@/components/cards/preview-player";
import { youtubeSearchUrl } from "@/lib/providers/deezer";
import { getLocale, getT } from "@/i18n/server";
import { LOCALE_TAG } from "@/i18n/config";

const PROVIDER_NAME: Record<ContentItem["provider"], string> = {
  tmdb: "TMDB",
  deezer: "Deezer",
  tvmaze: "TVmaze",
  wikidata: "Wikipedia",
  gbooks: "Google Books",
  openlibrary: "Open Library",
};

function langName(code: string | null | undefined, tag: string) {
  if (!code) return null;
  try {
    const n = new Intl.DisplayNames([tag], { type: "language" }).of(code.slice(0, 2));
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : code;
  } catch {
    return code;
  }
}

const FACT_KEY: Record<string, string> = {"Estreno":"premiere","Publicación":"published","Lanzamiento":"release","Duración":"duration","Temporadas":"seasons","Episodios":"episodes","Estado":"status","Álbum":"album","Pistas":"tracks","Sello":"label","BPM":"bpm","Cadena":"network","País":"country","Editorial":"publisher","Páginas":"pages","ISBN":"isbn","Guion":"writers","Idioma original":"originalLanguage","Idiomas":"languages"};

function fmtDuration(min?: number | null) {
  if (!min) return null;
  const h = Math.floor(min / 60);
  return h ? `${h} h ${min % 60} min` : `${min} min`;
}

function msToMin(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const STATUS_KEY: Record<string, string> = {
  "Returning Series": "returning", Ended: "ended", Canceled: "canceled", "In Production": "inProduction", Planned: "planned", Pilot: "pilot",
  Released: "released", "Post Production": "postProduction",
};

async function load(refParam: string): Promise<ItemDetail | { error: string }> {
  const ref = decodeURIComponent(refParam);
  if (!parseRef(ref)) notFound();
  try {
    return await getItem(ref);
  } catch (err) {
    if (err instanceof ProviderError && err.code === "not_found") notFound();
    return { error: err instanceof ProviderError ? err.code : "internal" };
  }
}

export async function detailMetadata(refParam: string): Promise<Metadata> {
  const ref = decodeURIComponent(refParam);
  if (!parseRef(ref)) return { title: (await getT())("common.errors.not_found") };
  try {
    const { item } = await getItem(ref);
    return {
      title: item.title,
      description: item.description?.slice(0, 160) ?? `${(await getT())(`common.categories.${item.category}`)} · MOOD`,
      openGraph: item.image ? { images: [{ url: item.image }] } : undefined,
    };
  } catch {
    return { title: "MOOD" };
  }
}

export async function DetailView({ refParam, category }: { refParam: string; category: Category }) {
  const data = await load(refParam);
  if ("error" in data) return <ErrorState message={data.error} />;
  const { item, tracks, albums } = data;
  const t = await getT();
  const tag = LOCALE_TAG[await getLocale()];
  // Keep URLs canonical: an item always lives under its own category.
  if (item.category !== category) redirect(itemHref(item));

  const m = item.meta ?? {};
  const facts: [string, string | number | null | undefined][] = [
    ["Estreno", item.category === "movies" || item.category === "series" ? item.releaseDate : null],
    ["Publicación", item.category === "books" ? item.releaseDate : null],
    ["Lanzamiento", item.category === "music" && item.kind !== "artist" ? item.releaseDate : null],
    ["Duración", item.category === "movies" ? fmtDuration(m.runtime as number) : item.category === "series" ? (m.runtime ? t("detail.perEpisode", { min: m.runtime as number }) : null) : item.kind === "track" && m.durationMs ? msToMin(m.durationMs as number) : null],
    ["Temporadas", m.seasons],
    ["Episodios", m.episodes],
    ["Estado", m.status ? (STATUS_KEY[m.status as string] ? t(`detail.statusValue.${STATUS_KEY[m.status as string]}`) : (m.status as string)) : null],
    ["Álbum", m.album],
    ["Pistas", m.totalTracks],
    ["Sello", m.label],
    ["BPM", m.bpm],
    ["Cadena", m.network],
    ["País", m.country],
    ["Editorial", m.publisher],
    ["Páginas", m.pages],
    ["ISBN", (m.isbn13 ?? m.isbn10) as string],
    ["Guion", m.writers],
    ["Idioma original", langName(item.language, tag)],
    ["Idiomas", m.languages],
  ];
  const visibleFacts = facts.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => [t(`detail.facts.${FACT_KEY[k] ?? k}`), v] as const);

  return (
    <article>
      {item.backdrop && (
        <div className="relative -mx-5 -mt-8 mb-10 h-[38vh] min-h-[260px] overflow-hidden md:-mx-10 md:-mt-12 md:h-[46vh]">
          <img src={item.backdrop} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/40 to-transparent" />
        </div>
      )}

      <div className={item.backdrop ? "relative -mt-44 grid gap-8 md:-mt-56 md:grid-cols-[260px_1fr] md:gap-12" : "grid gap-8 md:grid-cols-[260px_1fr] md:gap-12"}>
        <Cover
          src={item.image}
          alt={item.title}
          category={item.category}
          priority
          className={`w-48 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)] ring-1 ring-fg/5 md:w-full ${item.category === "music" ? "aspect-square" : "aspect-[2/3]"}`}
          rounded={item.kind === "artist" ? "rounded-full" : "rounded-2xl"}
        />
        <div className="md:pt-24">
          <p className="eyebrow">
            {t(`common.categories.${item.category}`)}
            {item.year ? ` · ${item.year}` : ""}
          </p>
          <h1 className="mt-3 text-balance font-heading text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-6xl">{item.title}</h1>
          {item.originalTitle && item.originalTitle !== item.title && <p className="mt-2 text-sm italic text-subtle">{item.originalTitle}</p>}
          {item.subtitle && (
            <p className="mt-3 text-lg text-soft">
              {item.category === "movies" ? "Dirigida por " : item.category === "series" ? "Creada por " : item.category === "books" ? "de " : ""}
              <span className="font-medium text-fg">{item.subtitle}</span>
            </p>
          )}
          {typeof m.tagline === "string" && <p className="mt-4 font-heading text-lg italic text-soft">“{m.tagline}”</p>}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {item.rating ? (
              <span className="inline-flex h-7 items-center gap-1 rounded-full bg-fg px-3 text-xs font-semibold text-canvas">
                <Star className="size-3 fill-canvas" /> {item.rating.toFixed(1)}
                {item.ratingCount ? <span className="font-normal text-line">· {item.ratingCount.toLocaleString(tag)}</span> : null}
              </span>
            ) : null}
            {item.genres.slice(0, 6).map((g) => (
              <span key={g} className="inline-flex h-7 items-center rounded-full border border-line bg-panel px-3 text-xs text-soft">{g}</span>
            ))}
          </div>

          {item.provider === "deezer" && item.kind === "track" && m.hasPreview ? (
            <PreviewPlayer trackRef={item.ref} title={item.title} className="mt-6 w-fit" />
          ) : null}

          <div className="mt-7">
            <ItemActions item={item} />
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {item.externalUrl && (
              <Button nativeButton={false} variant="link" className="h-auto px-0 text-fg" render={<a href={item.externalUrl} target="_blank" rel="noreferrer" />}>
                {t(item.provider === "deezer" ? "detail.listenOn" : item.provider === "wikidata" ? "detail.readOn" : "detail.viewOn", { name: PROVIDER_NAME[item.provider] })} <ArrowUpRight />
              </Button>
            )}
            {item.category === "music" && (
              <Button nativeButton={false} variant="link" className="ml-4 h-auto px-0 text-fg" render={<a href={youtubeSearchUrl(item)} target="_blank" rel="noreferrer" />}>
                {item.kind === "artist" ? t("detail.searchYouTube") : t("detail.listenOn", { name: "YouTube" })} <ArrowUpRight />
              </Button>
            )}
            {typeof m.previewLink === "string" && (
              <Button nativeButton={false} variant="link" className="ml-4 h-auto px-0 text-fg" render={<a href={m.previewLink} target="_blank" rel="noreferrer" />}>
                {t("detail.preview")} <ArrowUpRight />
              </Button>
            )}
            {typeof m.openLibraryUrl === "string" && (
              <Button nativeButton={false} variant="link" className="ml-4 h-auto px-0 text-fg" render={<a href={m.openLibraryUrl} target="_blank" rel="noreferrer" />}>
                Open Library <ArrowUpRight />
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_320px]">
        <div className="space-y-12">
          {item.description && (
            <section>
              <SectionHeader eyebrow={t("detail.synopsis")} title={item.category === "books" ? t("detail.aboutBook") : t("detail.story")} />
              <p className="max-w-3xl whitespace-pre-line text-[15px] leading-[1.8] text-soft">{item.description}</p>
            </section>
          )}

          {item.cast && item.cast.length > 0 && (
            <section>
              <SectionHeader eyebrow={t("detail.cast")} title={t("detail.castTitle")} />
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {item.cast.slice(0, 12).map((p) => (
                  <li key={p.name + p.role} className="flex items-center gap-3">
                    <div className="size-12 shrink-0 overflow-hidden rounded-full bg-line">
                      {p.image && <img src={p.image} alt={p.name} loading="lazy" className="size-full object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/${item.category}?q=${encodeURIComponent(p.name)}&field=person`} className="line-clamp-1 text-sm font-medium text-fg hover:underline">{p.name}</Link>
                      {p.role && <p className="line-clamp-1 text-xs text-subtle">{p.role}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tracks && tracks.length > 0 && (
            <section>
              <SectionHeader eyebrow={t("detail.facts.album")} title={t("detail.tracklist")} />
              <ol className="divide-y divide-line rounded-2xl border border-line bg-panel">
                {tracks.map((t) => (
                  <li key={t.id}>
                    <Link href={itemHref({ ref: `${item.provider}:track:${t.id}`, category: "music" })} className="flex items-center gap-4 px-4 py-3 text-sm hover:bg-line/30">
                      <span className="w-6 text-right tabular-nums text-subtle">{t.number}</span>
                      <span className="flex-1 text-fg">{t.name}</span>
                      <span className="tabular-nums text-subtle">{msToMin(t.durationMs)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {albums && albums.length > 0 && <Rail eyebrow={t("detail.discography")} title={t("detail.albumsSingles")} items={albums} />}

          <SimilarSection item={item} />
        </div>

        <aside className="space-y-6">
          {visibleFacts.length > 0 && (
            <dl className="divide-y divide-line rounded-2xl border border-line bg-panel px-5">
              {visibleFacts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-subtle">{k}</dt>
                  <dd className="text-right text-fg">{String(v)}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="space-y-3 rounded-2xl bg-fg p-6 text-canvas">
            <p className="eyebrow !text-line">{t("detail.further")}</p>
            <p className="font-heading text-lg font-bold leading-snug">{t("detail.connect", { title: item.title })}</p>
            <Button nativeButton={false} render={<Link href={`/discover/cross?ref=${encodeURIComponent(item.ref)}`} />} className="h-10 w-full rounded-full bg-canvas text-fg hover:bg-line">
              <Orbit /> {t("nav.cross")}
            </Button>
            <Button nativeButton={false} render={<Link href={`/discover/match?a=${encodeURIComponent(item.ref)}`} />} variant="outline" className="h-10 w-full rounded-full border-soft bg-transparent text-canvas hover:bg-soft hover:text-canvas">
              <GitCompareArrows /> {t("detail.compare")}
            </Button>
          </div>
          {item.keywords.length > 0 && (
            <div>
              <p className="eyebrow mb-3">{t("detail.keywords")}</p>
              <div className="flex flex-wrap gap-1.5">
                {item.keywords.slice(0, 16).map((k) => (
                  <span key={k} className="rounded-full bg-line/50 px-2.5 py-1 text-xs text-soft">{k}</span>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
