/** Normalized content model shared by every provider (Deezer, TMDB, TVmaze, Wikidata, Google Books, Open Library). */

export type Category = "music" | "movies" | "series" | "books";
export type ContentKind = "track" | "album" | "artist" | "movie" | "tv" | "book";
export type Provider = "deezer" | "tmdb" | "tvmaze" | "wikidata" | "gbooks" | "openlibrary";

export interface Person {
  name: string;
  role?: string;
  image?: string | null;
}

export interface ContentItem {
  /** Global reference: `${provider}:${kind}:${providerId}` */
  ref: string;
  provider: Provider;
  kind: ContentKind;
  category: Category;
  providerId: string;
  title: string;
  originalTitle?: string | null;
  /** Artist, director/creator or author shown under the title. */
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  backdrop?: string | null;
  year?: number | null;
  releaseDate?: string | null;
  genres: string[];
  keywords: string[];
  /** Creators: artists, directors, creators, authors. */
  creators: string[];
  /** Cast or featured people (actors, collaborators). */
  cast?: Person[];
  language?: string | null;
  rating?: number | null; // 0–10 when the provider gives one
  ratingCount?: number | null;
  externalUrl?: string | null;
  /** Category-specific metadata (runtime, seasons, pages, isbn, album…). */
  meta?: Record<string, string | number | null | undefined>;
}

export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalResults: number;
  hasMore: boolean;
}

export type Tier = "very-close" | "similar" | "related" | "unexpected";

export interface Recommendation {
  item: ContentItem;
  score: number; // 0..1
  tier: Tier;
  reasons: string[];
  explanation: string;
  /** Semantic engine details (present when the semantic engine ranked this item). */
  sem?: RecommendationSemantics;
}

export interface RecommendationSemantics {
  /** Similarity per facet (emo, atm, thm, sty, frm, genre, creators), 0..1. */
  facets: Partial<Record<string, number>>;
  /** Dimensions both works share strongly (ids like "atm.dreamlike"). */
  shared: string[];
  /** Strong dimensions of this work that the seed lacks. */
  differs: string[];
  /** This work's own strongest dimensions. */
  tags: string[];
  /** Experiences it is good for (ids like "reflect"). */
  experiences: string[];
  confidence: number;
  level: "low" | "medium" | "high";
  sharedCreators: string[];
  crossCategory: boolean;
  /** Compact semantic vector (top dimensions), stored with feedback to learn the user's taste. */
  vector: Record<string, number>;
  /** Verified labels behind the shared dimensions. */
  evidence: Record<string, string[]>;
  /** Music: "key ideas" that say what kind of music it is (see lib/semantics/music-genres). */
  keyIdeas?: { families: string[]; styles: string[]; sound: string[]; feel: string[] };
  /** Music: genre families shared with the seed. */
  sharedFamilies?: string[];
}

export type RatingValue = "love" | "like" | "dislike";

export const CATEGORY_LABEL: Record<Category, string> = {
  music: "Música",
  movies: "Películas",
  series: "Series",
  books: "Libros",
};

export const TIER_LABEL: Record<Tier, string> = {
  "very-close": "Muy parecido",
  similar: "Similar",
  related: "Relacionado",
  unexpected: "Descubrimiento inesperado",
};

export function kindToCategory(kind: ContentKind): Category {
  if (kind === "movie") return "movies";
  if (kind === "tv") return "series";
  if (kind === "book") return "books";
  return "music";
}

export function makeRef(provider: Provider, kind: ContentKind, id: string) {
  return `${provider}:${kind}:${id}`;
}

export function parseRef(ref: string): { provider: Provider; kind: ContentKind; id: string } | null {
  const decoded = decodeURIComponent(ref);
  const [provider, kind, ...rest] = decoded.split(":");
  const id = rest.join(":");
  const providers: Provider[] = ["deezer", "tmdb", "tvmaze", "wikidata", "gbooks", "openlibrary"];
  const kinds: ContentKind[] = ["track", "album", "artist", "movie", "tv", "book"];
  if (!providers.includes(provider as Provider) || !kinds.includes(kind as ContentKind) || !id) return null;
  if (!/^[A-Za-z0-9_\-]{1,64}$/.test(id)) return null;
  return { provider: provider as Provider, kind: kind as ContentKind, id };
}

/** URL of the detail page for an item. */
export function itemHref(item: Pick<ContentItem, "ref" | "category">) {
  const base: Record<Category, string> = { music: "/music", movies: "/movies", series: "/series", books: "/books" };
  return `${base[item.category]}/${encodeURIComponent(item.ref)}`;
}
