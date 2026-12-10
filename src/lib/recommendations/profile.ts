/**
 * Taste profile: aggregated, weighted preferences built from the user's
 * favorites, ratings, onboarding answers and mood choices.
 */
import type { Category, ContentItem, RatingValue } from "@/types/content";
import type { SemanticTaste } from "@/lib/semantics/taste";
import { norm, themesFrom, type Theme } from "./taxonomy";
import { themeName } from "./labels";
import type { Features } from "./engine";

export interface TasteProfile {
  themes: Record<string, number>;
  genres: Record<string, number>; // keyed by normalized genre
  genreLabels: Record<string, string>; // normalized → display label
  creators: Record<string, number>; // keyed by normalized name
  creatorLabels: Record<string, string>;
  creatorsByCategory: Record<Category, Record<string, number>>;
  genresByCategory: Record<Category, Record<string, number>>;
  languages: Record<string, number>;
  decades: Record<string, number>;
  categories: Record<Category, number>;
  signals: number;
  /** Learned semantic taste (emotions, atmospheres, themes…), see lib/semantics/taste. */
  sem?: SemanticTaste | null;
}

export interface Signal {
  item: Pick<ContentItem, "ref" | "category" | "genres" | "creators" | "keywords" | "year" | "language"> & { title?: string };
  weight: number;
}

export const RATING_WEIGHT: Record<RatingValue, number> = { love: 3, like: 1.5, dislike: -2 };
export const FAVORITE_WEIGHT = 2;
export const WATCHLIST_WEIGHT = 0.75;

const emptyCat = (): Record<Category, Record<string, number>> => ({ music: {}, movies: {}, series: {}, books: {} });

export function emptyProfile(): TasteProfile {
  return {
    themes: {}, genres: {}, genreLabels: {}, creators: {}, creatorLabels: {},
    creatorsByCategory: emptyCat(), genresByCategory: emptyCat(),
    languages: {}, decades: {}, categories: { music: 0, movies: 0, series: 0, books: 0 }, signals: 0,
  };
}

const add = (rec: Record<string, number>, key: string, w: number) => {
  rec[key] = Math.round(((rec[key] ?? 0) + w) * 100) / 100;
};

export function buildProfile(signals: Signal[], extra?: { themes?: Theme[]; genres?: string[]; categories?: Category[] }): TasteProfile {
  const p = emptyProfile();
  for (const { item, weight } of signals) {
    p.signals++;
    if (weight > 0) p.categories[item.category] += weight;
    for (const g of item.genres) {
      const k = norm(g);
      if (!k) continue;
      add(p.genres, k, weight);
      add(p.genresByCategory[item.category], k, weight);
      p.genreLabels[k] ??= g;
    }
    for (const c of item.creators) {
      const k = norm(c);
      if (!k) continue;
      add(p.creators, k, weight);
      add(p.creatorsByCategory[item.category], k, weight);
      p.creatorLabels[k] ??= c;
    }
    themesFrom([...item.genres, ...item.keywords]).forEach((t) => add(p.themes, t, weight));
    if (item.language) add(p.languages, item.language.slice(0, 2), weight);
    if (item.year) add(p.decades, String(Math.floor(item.year / 10) * 10), weight);
  }
  // Explicit onboarding preferences count like a "like".
  extra?.themes?.forEach((t) => add(p.themes, t, 1.5));
  extra?.genres?.forEach((g) => {
    const k = norm(g);
    add(p.genres, k, 1.5);
    p.genreLabels[k] ??= g;
    themesFrom([g]).forEach((t) => add(p.themes, t, 1));
  });
  extra?.categories?.forEach((c) => (p.categories[c] += 1));
  return p;
}

function maxAbs(rec: Record<string, number>) {
  return Math.max(1, ...Object.values(rec).map(Math.abs));
}

/**
 * Affinity of an item to the profile in [-1, 1].
 * Positive when it matches liked themes/genres/creators, negative for disliked ones.
 */
export function affinity(item: ContentItem, p: TasteProfile, f?: Features): { score: number; hits: string[] } {
  if (!p.signals && !Object.keys(p.themes).length) return { score: 0, hits: [] };
  const themes = f?.themes ?? themesFrom([...item.genres, ...item.keywords]);
  const genres = f?.genres ?? new Set(item.genres.map(norm));
  const creators = f?.creators ?? new Set(item.creators.map(norm));
  const hits: string[] = [];

  const tMax = maxAbs(p.themes);
  let t = 0;
  themes.forEach((th) => {
    const v = (p.themes[th] ?? 0) / tMax;
    t += v;
    if (v > 0.4) hits.push(themeName(th));
  });
  t = themes.size ? t / Math.max(2, themes.size) : 0;

  const gMax = maxAbs(p.genres);
  let g = 0;
  genres.forEach((x) => (g += (p.genres[x] ?? 0) / gMax));
  g = genres.size ? g / Math.max(2, genres.size) : 0;

  const cMax = maxAbs(p.creators);
  let c = 0;
  creators.forEach((x) => {
    const v = (p.creators[x] ?? 0) / cMax;
    c = Math.max(c, v);
    if (v > 0.3) hits.unshift(p.creatorLabels[x] ?? x);
  });

  const score = Math.max(-1, Math.min(1, t * 0.45 + g * 0.3 + c * 0.25));
  return { score, hits: [...new Set(hits)].slice(0, 3) };
}

/** Top entries of a weighted record, for charts and summaries. */
export function top(rec: Record<string, number>, n = 8, labels?: Record<string, string>) {
  return Object.entries(rec)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => ({ key: k, label: labels?.[k] ?? k, value: v }));
}

export function topThemes(p: TasteProfile, n = 6): Theme[] {
  return top(p.themes, n).map((x) => x.key as Theme);
}
