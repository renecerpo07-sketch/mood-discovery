import "server-only";
import { fetchJson, memo } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page, type Person } from "@/types/content";

/**
 * TVmaze public API — TV series (no key). Docs: https://www.tvmaze.com/api
 * Used for series whenever TMDB is not configured. Data licensed CC BY-SA by TVmaze.
 * Rate limit: ~20 calls / 10 s per IP, so pools are cached for hours.
 */

const API = "https://api.tvmaze.com";

async function get<T>(path: string, ttl = 3600) {
  return fetchJson<T>(API + path, { provider: "tvmaze", ttl });
}

/* ---------- raw types ---------- */
interface Img { medium?: string; original?: string }
export interface RawShow {
  id: number;
  url: string;
  name: string;
  type?: string;
  language?: string | null;
  genres: string[];
  status?: string;
  runtime?: number | null;
  averageRuntime?: number | null;
  premiered?: string | null;
  ended?: string | null;
  officialSite?: string | null;
  rating?: { average: number | null };
  weight?: number;
  network?: { name: string; country?: { code: string } | null } | null;
  webChannel?: { name: string } | null;
  image?: Img | null;
  summary?: string | null;
  _embedded?: {
    cast?: { person: { name: string; image?: Img | null }; character?: { name: string } }[];
    crew?: { type: string; person: { name: string } }[];
    seasons?: { number: number; episodeOrder?: number | null }[];
  };
}

/** TVmaze language names → ISO 639-1 (MOOD and the finder filter use codes). */
const LANG: Record<string, string> = {
  English: "en", Spanish: "es", French: "fr", Italian: "it", German: "de", Portuguese: "pt", Japanese: "ja", Korean: "ko",
  Chinese: "zh", Swedish: "sv", Danish: "da", Norwegian: "no", Dutch: "nl", Turkish: "tr", Hindi: "hi", Russian: "ru", Polish: "pl",
};
export const languageCode = (name?: string | null) => (name ? LANG[name] ?? null : null);

/** TMDB TV genre ids (used across MOOD's moods/taxonomy) → TVmaze genres. */
export const TMDB_TV_GENRE_TO_TVMAZE: Record<string, string[]> = {
  "10759": ["Action", "Adventure"], "16": ["Anime"], "35": ["Comedy"], "80": ["Crime"], "99": ["Nature", "History"],
  "18": ["Drama"], "10751": ["Family"], "10762": ["Children"], "9648": ["Mystery"], "10765": ["Science-Fiction", "Fantasy", "Supernatural"],
  "10768": ["War", "History"], "37": ["Western"], "10749": ["Romance"], "27": ["Horror"], "53": ["Thriller"],
};

/** Spanish labels for TVmaze genres (display only; the taxonomy reads both languages). */
const GENRE_ES: Record<string, string> = {
  Action: "Acción", Adventure: "Aventura", Anime: "Anime", Children: "Infantil", Comedy: "Comedia", Crime: "Crimen", Drama: "Drama",
  Espionage: "Espionaje", Family: "Familia", Fantasy: "Fantasía", Food: "Cocina", History: "Historia", Horror: "Terror", Legal: "Legal",
  Medical: "Médica", Music: "Música", Mystery: "Misterio", Nature: "Naturaleza", Romance: "Romance", "Science-Fiction": "Ciencia ficción",
  Sports: "Deporte", Supernatural: "Sobrenatural", Thriller: "Suspense", Travel: "Viajes", War: "Bélica", Western: "Western", DIY: "Bricolaje", Adult: "Adultos",
};

const stripHtml = (s?: string | null) => (s ? s.replace(/<[^>]+>/g, "").replace(/\s+\n/g, "\n").trim() : null);
const https = (u?: string | null) => (u ? u.replace(/^http:/, "https:") : null);

export function normalizeShow(s: RawShow): ContentItem {
  const e = s._embedded;
  const creators = e?.crew?.filter((c) => c.type === "Creator").map((c) => c.person.name) ?? [];
  const cast: Person[] | undefined = e?.cast?.slice(0, 16).map((c) => ({ name: c.person.name, role: c.character?.name, image: https(c.person.image?.medium) }));
  const episodes = e?.seasons?.reduce((n, x) => n + (x.episodeOrder ?? 0), 0);
  return {
    ref: makeRef("tvmaze", "tv", String(s.id)),
    provider: "tvmaze",
    kind: "tv",
    category: "series",
    providerId: String(s.id),
    title: s.name,
    subtitle: creators.length ? creators.join(", ") : null,
    description: stripHtml(s.summary),
    image: https(s.image?.original ?? s.image?.medium),
    year: s.premiered ? Number(s.premiered.slice(0, 4)) : null,
    releaseDate: s.premiered ?? null,
    genres: s.genres.map((g) => GENRE_ES[g] ?? g),
    keywords: [s.type, ...(s.genres ?? [])].filter((x): x is string => Boolean(x) && x !== "Scripted"),
    creators,
    cast,
    language: languageCode(s.language),
    rating: s.rating?.average ?? null,
    externalUrl: s.url,
    meta: {
      runtime: s.averageRuntime ?? s.runtime ?? null,
      seasons: e?.seasons?.length || null,
      episodes: episodes || null,
      status: s.status ?? null,
      network: s.network?.name ?? s.webChannel?.name ?? null,
      weight: s.weight ?? null,
    },
  };
}

/** Title search (TVmaze returns up to 10 best matches, no pagination). */
export async function search(q: string, opts: { year?: number } = {}): Promise<Page<ContentItem>> {
  const res = await get<{ show: RawShow }[]>(`/search/shows?q=${encodeURIComponent(q)}`, 1800);
  let items = res.map((r) => normalizeShow(r.show));
  if (opts.year) items = items.filter((i) => i.year === opts.year);
  return { items, page: 1, totalPages: 1, totalResults: items.length, hasMore: false };
}

export async function details(id: string) {
  return normalizeShow(await get<RawShow>(`/shows/${id}?embed[]=cast&embed[]=crew&embed[]=seasons`, 21600));
}

/**
 * Pool of well-known shows used for browsing, filtering and recommendations:
 * what is airing today on streaming + US/UK TV (fresh), plus the first index pages (long-running classics).
 * TVmaze has no popularity endpoint; `weight` is its own popularity score.
 */
export async function pool(): Promise<RawShow[]> {
  return memo("tvmaze:pool", 21600, async () => {
    const [web, us, gb, p0, p1] = await Promise.all([
      get<{ _embedded?: { show?: RawShow } }[]>("/schedule/web", 21600).catch(() => []),
      get<{ show?: RawShow }[]>("/schedule?country=US", 21600).catch(() => []),
      get<{ show?: RawShow }[]>("/schedule?country=GB", 21600).catch(() => []),
      get<RawShow[]>("/shows?page=0", 86400).catch(() => []),
      get<RawShow[]>("/shows?page=1", 86400).catch(() => []),
    ]);
    const all = [
      ...web.map((e) => e._embedded?.show),
      ...us.map((e) => e.show),
      ...gb.map((e) => e.show),
      ...p0,
      ...p1,
    ].filter((s): s is RawShow => Boolean(s && s.id && s.image));
    const byId = new Map<number, RawShow>();
    for (const s of all) if (!byId.has(s.id)) byId.set(s.id, s);
    return [...byId.values()];
  });
}

export interface ShowFilters {
  /** TMDB TV genre ids, "|" = any of, "," = all of. */
  genre?: string;
  year?: number;
  language?: string;
  sort?: "popularity.desc" | "vote_average.desc" | "first_air_date.desc" | "primary_release_date.desc";
  list?: "popular" | "top_rated" | "trending";
  page?: number;
}

const PAGE = 20;

export function filterShows(shows: RawShow[], f: ShowFilters): RawShow[] {
  let out = shows;
  if (f.genre) {
    const all = f.genre.includes(",");
    const groups = f.genre.split(/[|,]/).filter(Boolean).map((id) => TMDB_TV_GENRE_TO_TVMAZE[id] ?? []);
    out = out.filter((s) => (all ? groups.every((g) => g.some((x) => s.genres.includes(x))) : groups.some((g) => g.some((x) => s.genres.includes(x)))));
  }
  if (f.year) out = out.filter((s) => s.premiered?.startsWith(String(f.year)));
  if (f.language) out = out.filter((s) => languageCode(s.language) === f.language);
  const sort = f.sort ?? (f.list === "top_rated" ? "vote_average.desc" : "popularity.desc");
  const key =
    sort === "vote_average.desc"
      ? (s: RawShow) => (s.rating?.average ?? 0) * 10 + (s.weight ?? 0) / 100
      : sort === "first_air_date.desc" || sort === "primary_release_date.desc"
        ? (s: RawShow) => Number((s.premiered ?? "0").replace(/-/g, ""))
        : (s: RawShow) => (s.weight ?? 0) * 10 + (s.rating?.average ?? 0);
  return [...out].sort((a, b) => key(b) - key(a));
}

export async function browse(f: ShowFilters = {}): Promise<Page<ContentItem>> {
  let shows = await pool();
  // "Tendencia" = what is airing this week, ordered by TVmaze popularity.
  if (f.list === "trending" && !f.genre && !f.year) shows = shows.filter((s) => s.status === "Running");
  const sorted = filterShows(shows, f);
  const page = f.page ?? 1;
  const items = sorted.slice((page - 1) * PAGE, page * PAGE).map(normalizeShow);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE));
  return { items, page, totalPages, totalResults: sorted.length, hasMore: page < totalPages };
}

/** Shows of a person (as cast or creator). */
export async function personWorks(name: string): Promise<ContentItem[]> {
  const people = await get<{ person: { id: number } }[]>(`/search/people?q=${encodeURIComponent(name)}`, 3600);
  const id = people[0]?.person.id;
  if (!id) return [];
  const [cast, crew] = await Promise.all([
    get<{ _embedded?: { show?: RawShow } }[]>(`/people/${id}/castcredits?embed=show`, 21600).catch(() => []),
    get<{ _embedded?: { show?: RawShow } }[]>(`/people/${id}/crewcredits?embed=show`, 21600).catch(() => []),
  ]);
  const seen = new Set<number>();
  return [...cast, ...crew]
    .map((c) => c._embedded?.show)
    .filter((s): s is RawShow => Boolean(s) && !seen.has(s!.id) && Boolean(seen.add(s!.id)))
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .map(normalizeShow);
}

/** Spanish genre list exposed with TMDB-compatible ids (so moods, taxonomy and filters stay the same). */
export const TV_GENRES: { id: number; name: string }[] = [
  { id: 10759, name: "Acción y aventura" }, { id: 16, name: "Animación" }, { id: 35, name: "Comedia" }, { id: 80, name: "Crimen" },
  { id: 99, name: "Documental" }, { id: 18, name: "Drama" }, { id: 10751, name: "Familia" }, { id: 10762, name: "Infantil" },
  { id: 9648, name: "Misterio" }, { id: 10749, name: "Romance" }, { id: 10765, name: "Ciencia ficción y fantasía" },
  { id: 27, name: "Terror" }, { id: 53, name: "Suspense" }, { id: 10768, name: "Bélica" }, { id: 37, name: "Western" },
];
