import "server-only";
import { env } from "@/lib/env";
import { fetchJson, ProviderError } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page, type Person } from "@/types/content";
import { requestLocale } from "@/lib/i18n-request";
import { TMDB_LANGUAGE } from "@/i18n/config";

/**
 * TMDB integration (movies + TV).
 * Docs: https://developer.themoviedb.org/reference
 * This product uses the TMDB API but is not endorsed or certified by TMDB.
 */

const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

export type TmdbMedia = "movie" | "tv";

function ensureConfigured() {
  if (!env.tmdbToken && !env.tmdbKey) {
    throw new ProviderError("TMDB no está configurado (TMDB_API_READ_TOKEN)", "tmdb", undefined, "not_configured");
  }
}

function url(path: string, params: Record<string, string | number | undefined> = {}) {
  const u = new URL(BASE + path);
  if (!env.tmdbToken && env.tmdbKey) u.searchParams.set("api_key", env.tmdbKey);
  // Titles, synopses and genres in the visitor's language (TMDB falls back to the original when untranslated).
  if (!("language" in params)) u.searchParams.set("language", process.env.DEFAULT_CONTENT_LANGUAGE && requestLocale() === "es" ? env.defaultLanguage : TMDB_LANGUAGE[requestLocale()]);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  }
  return u.toString();
}

async function get<T>(path: string, params?: Record<string, string | number | undefined>, ttl = 3600) {
  ensureConfigured();
  return fetchJson<T>(url(path, params), {
    provider: "tmdb",
    ttl,
    headers: env.tmdbToken ? { Authorization: `Bearer ${env.tmdbToken}` } : undefined,
  });
}

export const tmdbImage = (path: string | null | undefined, size = "w500") => (path ? `${IMG}/${size}${path}` : null);

/* ---------- raw types (subset) ---------- */
interface RawListItem {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  original_language?: string;
  vote_average?: number;
  vote_count?: number;
  media_type?: string;
}
interface RawList {
  page: number;
  results: RawListItem[];
  total_pages: number;
  total_results: number;
}
interface RawGenre {
  id: number;
  name: string;
}
interface RawCredits {
  cast?: { name: string; character?: string; profile_path?: string | null; order?: number }[];
  crew?: { name: string; job?: string; department?: string }[];
}
interface RawDetails extends RawListItem {
  genres?: RawGenre[];
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
  tagline?: string;
  homepage?: string;
  spoken_languages?: { english_name: string; iso_639_1: string; name: string }[];
  created_by?: { name: string }[];
  credits?: RawCredits;
  aggregate_credits?: { cast?: { name: string; profile_path?: string | null; roles?: { character: string }[] }[] };
  keywords?: { keywords?: RawGenre[]; results?: RawGenre[] };
  recommendations?: RawList;
  similar?: RawList;
}

/* ---------- genres (cached) ---------- */
export async function getGenres(media: TmdbMedia): Promise<RawGenre[]> {
  const data = await get<{ genres: RawGenre[] }>(`/genre/${media}/list`, {}, 86400);
  return data.genres;
}

async function genreMap(media: TmdbMedia) {
  const g = await getGenres(media);
  return new Map(g.map((x) => [x.id, x.name]));
}

/* ---------- normalization ---------- */
function yearOf(date?: string) {
  const y = date ? Number(date.slice(0, 4)) : NaN;
  return Number.isFinite(y) && y > 1800 ? y : null;
}

export function normalizeListItem(raw: RawListItem, media: TmdbMedia, genres: Map<number, string>): ContentItem {
  const date = media === "movie" ? raw.release_date : raw.first_air_date;
  return {
    ref: makeRef("tmdb", media, String(raw.id)),
    provider: "tmdb",
    kind: media,
    category: media === "movie" ? "movies" : "series",
    providerId: String(raw.id),
    title: (media === "movie" ? raw.title : raw.name) ?? raw.title ?? raw.name ?? "Sin título",
    originalTitle: media === "movie" ? raw.original_title : raw.original_name,
    description: raw.overview || null,
    image: tmdbImage(raw.poster_path, "w500"),
    backdrop: tmdbImage(raw.backdrop_path, "w1280"),
    year: yearOf(date),
    releaseDate: date || null,
    genres: (raw.genre_ids ?? []).map((id) => genres.get(id)).filter(Boolean) as string[],
    keywords: [],
    creators: [],
    language: raw.original_language ?? null,
    rating: raw.vote_average ?? null,
    ratingCount: raw.vote_count ?? null,
    externalUrl: `https://www.themoviedb.org/${media}/${raw.id}`,
  };
}

async function normalizeList(data: RawList, media: TmdbMedia): Promise<Page<ContentItem>> {
  const genres = await genreMap(media);
  const totalPages = Math.min(data.total_pages, 500); // TMDB caps at page 500
  return {
    items: data.results.map((r) => normalizeListItem(r, media, genres)),
    page: data.page,
    totalPages,
    totalResults: data.total_results,
    hasMore: data.page < totalPages,
  };
}

export function normalizeDetails(raw: RawDetails, media: TmdbMedia): ContentItem {
  const base = normalizeListItem(raw, media, new Map());
  const directors = (raw.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name);
  const writers = (raw.credits?.crew ?? [])
    .filter((c) => c.department === "Writing")
    .map((c) => c.name)
    .slice(0, 3);
  const creators = media === "tv" ? (raw.created_by ?? []).map((c) => c.name) : directors;
  const cast: Person[] =
    media === "tv" && raw.aggregate_credits?.cast?.length
      ? raw.aggregate_credits.cast.slice(0, 12).map((c) => ({
          name: c.name,
          role: c.roles?.[0]?.character,
          image: tmdbImage(c.profile_path, "w185"),
        }))
      : (raw.credits?.cast ?? []).slice(0, 12).map((c) => ({
          name: c.name,
          role: c.character,
          image: tmdbImage(c.profile_path, "w185"),
        }));
  const kw = raw.keywords?.keywords ?? raw.keywords?.results ?? [];
  const runtime = media === "movie" ? raw.runtime : raw.episode_run_time?.[0];
  return {
    ...base,
    genres: (raw.genres ?? []).map((g) => g.name),
    keywords: kw.map((k) => k.name).slice(0, 25),
    creators,
    subtitle: creators.length ? creators.join(", ") : null,
    cast,
    meta: {
      runtime: runtime ?? null,
      seasons: raw.number_of_seasons ?? null,
      episodes: raw.number_of_episodes ?? null,
      status: raw.status ?? null,
      tagline: raw.tagline || null,
      homepage: raw.homepage || null,
      writers: writers.join(", ") || null,
      languages: (raw.spoken_languages ?? []).map((l) => l.name || l.english_name).join(", ") || null,
    },
  };
}

/* ---------- endpoints ---------- */
export async function search(media: TmdbMedia, query: string, page = 1, opts: { year?: number; language?: string } = {}) {
  const data = await get<RawList>(`/search/${media}`, {
    query,
    page,
    include_adult: "false",
    ...(opts.language ? { language: opts.language } : {}),
    ...(opts.year ? (media === "movie" ? { primary_release_year: opts.year } : { first_air_date_year: opts.year }) : {}),
  }, 900);
  return normalizeList(data, media);
}

export async function list(media: TmdbMedia, kind: "popular" | "top_rated" | "trending", page = 1) {
  const path = kind === "trending" ? `/trending/${media}/week` : `/${media}/${kind}`;
  return normalizeList(await get<RawList>(path, { page }, 3600), media);
}

export interface DiscoverFilters {
  genre?: string; // comma (AND) or pipe (OR) separated ids
  year?: number;
  sort?: "popularity.desc" | "vote_average.desc" | "primary_release_date.desc" | "first_air_date.desc";
  withPeople?: string; // movie only
  language?: string; // original language ISO 639-1
  keywords?: string;
  minVotes?: number;
  page?: number;
}

export async function discover(media: TmdbMedia, f: DiscoverFilters = {}) {
  const params: Record<string, string | number | undefined> = {
    page: f.page ?? 1,
    sort_by: f.sort ?? "popularity.desc",
    include_adult: "false",
    with_genres: f.genre,
    with_original_language: f.language,
    with_keywords: f.keywords,
    "vote_count.gte": f.minVotes ?? (f.sort === "vote_average.desc" ? 300 : undefined),
  };
  if (f.year) params[media === "movie" ? "primary_release_year" : "first_air_date_year"] = f.year;
  if (f.withPeople && media === "movie") params.with_people = f.withPeople;
  return normalizeList(await get<RawList>(`/discover/${media}`, params, 3600), media);
}

export async function details(media: TmdbMedia, id: string) {
  const append = media === "movie" ? "credits,keywords,recommendations,similar" : "credits,aggregate_credits,keywords,recommendations,similar";
  const raw = await get<RawDetails>(`/${media}/${id}`, { append_to_response: append }, 21600);
  const item = normalizeDetails(raw, media);
  const genres = await genreMap(media);
  const recs = (raw.recommendations?.results ?? []).map((r) => normalizeListItem(r, media, genres));
  const similar = (raw.similar?.results ?? []).map((r) => normalizeListItem(r, media, genres));
  return { item, recommendations: recs, similar };
}

/** Lightweight enrichment (genres + keywords + creators) for ranking candidates. */
export async function enrich(media: TmdbMedia, id: string) {
  const { item } = await details(media, id);
  return item;
}

interface RawPerson {
  id: number;
  name: string;
  known_for_department?: string;
  profile_path?: string | null;
  known_for?: RawListItem[];
}

export async function searchPeople(query: string, page = 1) {
  const data = await get<{ results: RawPerson[]; page: number; total_pages: number }>("/search/person", { query, page }, 900);
  return data.results.map((p) => ({
    id: String(p.id),
    name: p.name,
    department: p.known_for_department ?? null,
    image: tmdbImage(p.profile_path, "w185"),
  }));
}

interface RawCombinedCredits {
  cast: (RawListItem & { media_type: string })[];
  crew: (RawListItem & { media_type: string; job?: string })[];
}

/** Works of a person (actor, director or creator), filtered by media type. */
export async function personWorks(personId: string, media: TmdbMedia, role: "cast" | "crew" | "any" = "any") {
  const data = await get<RawCombinedCredits>(`/person/${personId}/combined_credits`, {}, 21600);
  const genres = await genreMap(media);
  const pool = [
    ...(role !== "crew" ? data.cast : []),
    ...(role !== "cast" ? data.crew.filter((c) => ["Director", "Creator", "Executive Producer", "Screenplay", "Writer"].includes(c.job ?? "")) : []),
  ].filter((r) => r.media_type === media);
  const seen = new Set<number>();
  return pool
    .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
    .slice(0, 40)
    .map((r) => normalizeListItem(r, media, genres));
}

export async function searchKeyword(query: string) {
  const data = await get<{ results: RawGenre[] }>("/search/keyword", { query }, 86400);
  return data.results;
}
