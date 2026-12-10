"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { ContentCard } from "@/components/cards/content-card";
import { Chip, EmptyState, ErrorState, GridSkeleton } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { useApi, usePaged } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { logSearch } from "@/lib/database/repo";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { LOCALE_TAG } from "@/i18n/config";
import type { Category, ContentItem } from "@/types/content";

interface FieldOption { value: string; label: string }
interface FinderConfig {
  placeholder: string;
  fields: FieldOption[];
  lists?: FieldOption[];
  genreChips?: string[]; // book subjects (free text)
  /** Genre list from /api/genres (Deezer for music, TMDB-compatible ids for movies/series). */
  apiGenres?: boolean;
  /** Only one genre at a time (Deezer charts are per genre). */
  singleGenre?: boolean;
  years?: boolean;
  sort?: FieldOption[];
  languages?: FieldOption[];
  aspect: string;
}

const LANGS: FieldOption[] = [
  { value: "", label: "finder.anyLang" },
  { value: "es", label: "lang:es" },
  { value: "en", label: "lang:en" },
  { value: "fr", label: "lang:fr" },
  { value: "it", label: "lang:it" },
  { value: "de", label: "lang:de" },
  { value: "pt", label: "lang:pt" },
  { value: "ja", label: "lang:ja" },
  { value: "ko", label: "lang:ko" },
];

export const FINDERS: Record<Category, FinderConfig> = {
  music: {
    placeholder: "finder.ph.music",
    fields: [
      { value: "track", label: "finder.tracks" },
      { value: "artist", label: "finder.artists" },
      { value: "album", label: "finder.albums" },
    ],
    apiGenres: true,
    singleGenre: true,
    aspect: "aspect-square",
  },
  movies: {
    placeholder: "finder.ph.movies",
    fields: [
      { value: "title", label: "finder.title" },
      { value: "person", label: "finder.actorDirector" },
    ],
    lists: [
      { value: "popular", label: "finder.popular" },
      { value: "top_rated", label: "finder.topRated" },
      { value: "trending", label: "finder.trending" },
    ],
    apiGenres: true,
    years: true,
    sort: [
      { value: "popularity.desc", label: "finder.popularity" },
      { value: "vote_average.desc", label: "finder.rating" },
      { value: "primary_release_date.desc", label: "finder.newest" },
    ],
    languages: LANGS,
    aspect: "aspect-[2/3]",
  },
  series: {
    placeholder: "finder.ph.series",
    fields: [
      { value: "title", label: "finder.title" },
      { value: "person", label: "finder.actorCreator" },
    ],
    lists: [
      { value: "popular", label: "finder.popular" },
      { value: "top_rated", label: "finder.topRated" },
      { value: "trending", label: "finder.trending" },
    ],
    apiGenres: true,
    years: true,
    sort: [
      { value: "popularity.desc", label: "finder.popularity" },
      { value: "vote_average.desc", label: "finder.rating" },
      { value: "first_air_date.desc", label: "finder.newest" },
    ],
    languages: LANGS,
    aspect: "aspect-[2/3]",
  },
  books: {
    placeholder: "finder.ph.books",
    fields: [
      { value: "all", label: "finder.all" },
      { value: "title", label: "finder.title" },
      { value: "author", label: "finder.author" },
      { value: "isbn", label: "finder.isbn" },
      { value: "subject", label: "finder.subject" },
      { value: "publisher", label: "finder.publisher" },
    ],
    lists: [
      { value: "", label: "finder.relevant" },
      { value: "new", label: "finder.new" },
    ],
    genreChips: ["fiction", "poetry", "mystery", "romance", "fantasy", "science fiction", "history", "philosophy", "biography", "psychology", "art", "travel"],
    languages: LANGS.slice(0, 7),
    aspect: "aspect-[2/3]",
  },
};

const OPEN_MOVIE_LISTS: FieldOption[] = [
  { value: "popular", label: "finder.featured" },
  { value: "trending", label: "finder.new" },
  { value: "top_rated", label: "finder.classics" },
];
const OPEN_MOVIE_SORTS: FieldOption[] = [
  { value: "popularity.desc", label: "finder.known" },
  { value: "primary_release_date.desc", label: "finder.newest" },
];


function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: FieldOption[]; label: string }) {
  const { t, locale } = useI18n();
  const names = new Intl.DisplayNames([LOCALE_TAG[locale]], { type: "language" });
  return (
    <label className="relative inline-flex">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 appearance-none rounded-full border border-line bg-panel pl-3.5 pr-8 text-[13px] text-fg outline-none transition-colors hover:border-subtle focus-visible:border-subtle"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label.startsWith("lang:") ? names.of(o.value) ?? o.value : t(o.label)}</option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-subtle">▼</span>
    </label>
  );
}

export function CatalogFinder({ category }: { category: Category }) {
  const cfg = FINDERS[category];
  const { t, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user } = useLibrary();

  const [input, setInput] = useState(params.get("q") ?? "");
  const q = params.get("q") ?? "";
  const field = params.get("field") ?? cfg.fields[0].value;
  // Without TMDB, movies come from Wikidata: no ratings, so lists/sorts change to what it can rank honestly.
  const status = useApi<{ tmdb: boolean }>(category === "movies" ? "/api/status" : null);
  const openMovies = category === "movies" && status.data?.tmdb === false;
  const lists = openMovies ? OPEN_MOVIE_LISTS : cfg.lists;
  const sorts = openMovies ? OPEN_MOVIE_SORTS : cfg.sort;
  const list = params.get("list") ?? lists?.[0]?.value ?? "";
  const genre = params.get("genre") ?? "";
  const year = params.get("year") ?? "";
  const sort = params.get("sort") ?? "";
  const language = params.get("language") ?? "";
  const [showFilters, setShowFilters] = useState(Boolean(genre || year || sort || language));

  // Keep the input in sync when the URL query changes (derived state, no effect).
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setInput(q);
  }

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const genresApi = useApi<{ id: number; name: string }[]>(cfg.apiGenres ? `/api/genres?category=${category}` : null);

  const key = JSON.stringify({ category, q, field, list, genre, year, sort, language });
  const makeUrl = useMemo(() => {
    return (page: number) => {
      const sp = new URLSearchParams({ page: String(page) });
      if (q) {
        sp.set("q", q);
        sp.set("category", category);
        sp.set("field", field);
        if (year) sp.set("year", year);
        if (language && category === "books") sp.set("language", language);
        return `/api/search?${sp}`;
      }
      sp.set("category", category);
      if (category === "music") sp.set("field", field);
      if (list) sp.set("list", list);
      if (genre) sp.set(category === "books" ? "subject" : "genre", genre);
      if (year) sp.set("year", year);
      if (sort) sp.set("sort", sort);
      if (language) sp.set("language", language);
      return `/api/browse?${sp}`;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const { items, loading, error, hasMore, total, loadMore, retry } = usePaged<ContentItem>(makeUrl, key);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = input.trim();
    update({ q: v });
    const sb = getBrowserSupabase();
    if (v && sb && user) logSearch(sb, v, category).catch(() => {});
  }

  const activeFilters = [genre, year, sort, language].filter(Boolean).length;

  return (
    <div>
      <form onSubmit={submit} role="search" className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex h-12 flex-1 items-center gap-3 rounded-full border border-line bg-panel pl-5 pr-1.5 focus-within:border-subtle">
          <Search className="size-4 shrink-0 text-subtle" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t(cfg.placeholder)} maxLength={200} aria-label={t(cfg.placeholder)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle" />
          {input && (
            <button type="button" aria-label={t("search.clear")} onClick={() => { setInput(""); update({ q: "" }); }} className="rounded-full p-1.5 text-subtle hover:text-fg">
              <X className="size-4" />
            </button>
          )}
          <Button type="submit" className="h-9 rounded-full px-4">{t("common.search.label")}</Button>
        </div>
        <Button type="button" variant="outline" className="h-12 rounded-full bg-panel px-5" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
          <SlidersHorizontal /> {t("finder.filters")} {activeFilters ? `(${activeFilters})` : ""}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {cfg.fields.length > 1 && cfg.fields.map((f) => (
          <Chip key={f.value} active={field === f.value} onClick={() => update({ field: f.value })}>{t(f.label)}</Chip>
        ))}
        {!q && lists && (
          <>
            <span className="mx-1 h-5 w-px bg-line" />
            {lists.map((l) => (
              <Chip key={l.value || "default"} active={list === l.value} onClick={() => update({ list: l.value })}>{t(l.label)}</Chip>
            ))}
          </>
        )}
      </div>

      {showFilters && (
        <div className="mt-4 space-y-4 rounded-2xl border border-line bg-panel/70 p-4">
          {cfg.apiGenres && (
            <div className="flex flex-wrap gap-2">
              {genresApi.error && <p className="w-full text-xs text-subtle">{t("finder.genresError")}</p>}
              {genresApi.loading && <Loader2 className="size-4 animate-spin text-subtle" />}
              {genresApi.data?.map((g) => {
                const selected = genre.split(",").filter(Boolean);
                const on = selected.includes(String(g.id));
                return (
                  <Chip
                    key={g.id}
                    active={on}
                    onClick={() =>
                      update({
                        genre: cfg.singleGenre
                          ? on ? "" : String(g.id)
                          : (on ? selected.filter((x) => x !== String(g.id)) : [...selected, String(g.id)]).join(","),
                      })
                    }
                  >
                    {g.name}
                  </Chip>
                );
              })}
              {q && <p className="w-full text-xs text-subtle">{t("finder.genresNote")}</p>}
            </div>
          )}
          {cfg.genreChips && (
            <div className="flex flex-wrap gap-2">
              {cfg.genreChips.map((g) => (
                <Chip key={g} active={genre === g} onClick={() => update({ genre: genre === g ? "" : g })}>
                  {category === "books" ? t(`finder.subjects.${g.replace(" ", "_")}`) : g}
                </Chip>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {cfg.years && (
              <label className="inline-flex items-center gap-2 text-[13px] text-soft">
                {t("finder.year")}
                <input
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={2100}
                  value={year}
                  onChange={(e) => update({ year: e.target.value.slice(0, 4) })}
                  placeholder="2026"
                  className="h-9 w-24 rounded-full border border-line bg-panel px-3.5 text-fg outline-none focus:border-subtle"
                />
              </label>
            )}
            {sorts && !q && <Select label={t("finder.sort")} value={sort || sorts[0].value} onChange={(v) => update({ sort: v })} options={sorts} />}
            {cfg.languages && (category === "books" || !q) && (
              <Select label={t("common.language.label")} value={language} onChange={(v) => update({ language: v })} options={cfg.languages} />
            )}
            {activeFilters > 0 && (
              <Button variant="ghost" size="sm" onClick={() => update({ genre: "", year: "", sort: "", language: "" })}>
                {t("finder.clear")}
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="mt-8">
        {q && !loading && !error && (
          <p className="mb-5 text-sm text-soft">
            {total ? t("finder.total", { count: total, n: total.toLocaleString(LOCALE_TAG[locale]), q }) : null}
          </p>
        )}
        {error && <ErrorState message={error.message} onRetry={retry} />}
        {!error && loading && items.length === 0 && <GridSkeleton aspect={cfg.aspect} />}
        {!loading && !error && items.length === 0 && (
          <EmptyState icon={Search} title={q ? t("finder.noResults") : t("common.state.empty")} text={q ? t("finder.noResultsText") : t("finder.adjust")} />
        )}
        {items.length > 0 && (
          <div className={cn("grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4", category === "music" ? "xl:grid-cols-5" : "xl:grid-cols-5")}>
            {items.map((item, i) => (
              <ContentCard key={item.ref} item={item} index={i % 20} />
            ))}
          </div>
        )}
        {hasMore && (
          <div className="mt-12 flex justify-center">
            <Button variant="outline" className="h-11 rounded-full bg-panel px-6" onClick={loadMore} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : null} {t("common.actions.loadMore")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
