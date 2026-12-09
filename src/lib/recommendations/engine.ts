/**
 * MOOD similarity engine.
 *
 * Transparent, metadata-based scoring (no AI / ML): every score is a weighted
 * combination of overlaps between genres, canonical themes, keywords,
 * creators, cast, era and language, optionally biased by the user's taste
 * profile. Every recommendation carries human-readable reasons.
 */
import { CATEGORY_LABEL, type ContentItem, type Recommendation, type Tier } from "@/types/content";
import { joinThemes, norm, themesFrom, THEME_LABEL, type Theme } from "./taxonomy";
import { affinity, type TasteProfile } from "./profile";

export interface Features {
  themes: Set<Theme>;
  genres: Set<string>;
  keywords: Set<string>;
  creators: Set<string>;
  cast: Set<string>;
  decade: number | null;
  year: number | null;
  language: string | null;
}

const DESCRIPTION_CUES_LIMIT = 600;

export function extractFeatures(item: ContentItem): Features {
  const genres = new Set(item.genres.map(norm).filter(Boolean));
  const keywords = new Set(item.keywords.map(norm).filter(Boolean));
  // Themes come from genres + keywords and, with lower reach, the synopsis.
  const themes = themesFrom([...item.genres, ...item.keywords]);
  if (item.description) {
    const fromText = themesFrom(item.description.slice(0, DESCRIPTION_CUES_LIMIT).split(/[.,;:!?]/));
    // Only add text-derived themes that are strong narrative markers.
    const strong: Theme[] = ["mystery", "romance", "war", "history", "coming-of-age", "melancholy", "nostalgia", "travel", "science", "music"];
    fromText.forEach((t) => strong.includes(t) && themes.add(t));
  }
  return {
    themes,
    genres,
    keywords,
    creators: new Set(item.creators.map(norm).filter(Boolean)),
    cast: new Set((item.cast ?? []).map((p) => norm(p.name)).filter(Boolean)),
    decade: item.year ? Math.floor(item.year / 10) * 10 : null,
    year: item.year ?? null,
    language: item.language ? item.language.slice(0, 2).toLowerCase() : null,
  };
}

export function jaccard<T>(a: Set<T>, b: Set<T>) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  a.forEach((x) => b.has(x) && inter++);
  return inter / (a.size + b.size - inter);
}

/** Overlap coefficient: forgiving when one side has few labels. */
export function overlap<T>(a: Set<T>, b: Set<T>) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  a.forEach((x) => b.has(x) && inter++);
  return inter / Math.min(a.size, b.size);
}

export function intersect<T>(a: Set<T>, b: Set<T>): T[] {
  const out: T[] = [];
  a.forEach((x) => b.has(x) && out.push(x));
  return out;
}

export function eraSimilarity(a: number | null, b: number | null) {
  if (a == null || b == null) return 0;
  const diff = Math.abs(a - b);
  return Math.max(0, 1 - diff / 25);
}

export interface Breakdown {
  score: number;
  sharedThemes: Theme[];
  sharedGenres: string[];
  sharedKeywords: string[];
  sharedCreators: string[];
  sharedCast: string[];
  sameEra: boolean;
  sameLanguage: boolean;
  crossCategory: boolean;
}

/** Core pairwise similarity in [0, 1]. */
export function similarity(seed: ContentItem, cand: ContentItem, fs = extractFeatures(seed), fc = extractFeatures(cand)): Breakdown {
  const cross = seed.category !== cand.category || isVirtual(seed);
  const themeSim = overlap(fs.themes, fc.themes) * 0.6 + jaccard(fs.themes, fc.themes) * 0.4;
  const genreSim = jaccard(fs.genres, fc.genres);
  const kwSim = overlap(fs.keywords, fc.keywords);
  const creatorShared = intersect(fs.creators, fc.creators);
  const castShared = intersect(fs.cast, fc.cast);
  const era = eraSimilarity(fs.year, fc.year);
  const lang = fs.language && fc.language && fs.language === fc.language ? 1 : 0;

  let score: number;
  if (cross) {
    // Different categories: only themes, era, language and shared keywords are meaningful.
    score = themeSim * 0.62 + kwSim * 0.1 + era * 0.16 + lang * 0.12;
  } else {
    score =
      themeSim * 0.28 +
      genreSim * 0.22 +
      kwSim * 0.16 +
      (creatorShared.length ? 0.16 : 0) +
      Math.min(castShared.length, 3) * 0.02 +
      era * 0.07 +
      lang * 0.05;
  }

  return {
    score: Math.max(0, Math.min(1, score)),
    sharedThemes: intersect(fs.themes, fc.themes),
    sharedGenres: cand.genres.filter((g) => fs.genres.has(norm(g))),
    sharedKeywords: cand.keywords.filter((k) => fs.keywords.has(norm(k))).slice(0, 4),
    sharedCreators: cand.creators.filter((c) => fs.creators.has(norm(c))),
    sharedCast: (cand.cast ?? []).map((p) => p.name).filter((n) => fs.cast.has(norm(n))).slice(0, 3),
    sameEra: fs.decade != null && fs.decade === fc.decade,
    sameLanguage: Boolean(lang),
    crossCategory: cross,
  };
}

/** Virtual seeds (moods, profile, surprise) describe a taste rather than a real title. */
export const isVirtual = (i: Pick<ContentItem, "ref">) => i.ref.startsWith("mood:");

export const TIER_THRESHOLDS = { "very-close": 0.55, similar: 0.38, related: 0.2 } as const;

export function tierFor(score: number): Tier {
  if (score >= TIER_THRESHOLDS["very-close"]) return "very-close";
  if (score >= TIER_THRESHOLDS.similar) return "similar";
  if (score >= TIER_THRESHOLDS.related) return "related";
  return "unexpected";
}

const NOUN: Record<ContentItem["kind"], string> = {
  movie: "esta película", tv: "esta serie", book: "este libro", track: "esta canción", album: "este álbum", artist: "este artista",
};

const CREATOR_ROLE: Record<ContentItem["kind"], string> = {
  movie: "director", tv: "creador", book: "autor", track: "artista", album: "artista", artist: "artista",
};

export function reasonsFor(b: Breakdown, seed: ContentItem, cand: ContentItem, profileHit?: string[]): string[] {
  const r: string[] = [];
  if (b.sharedCreators.length) r.push(`Mismo ${CREATOR_ROLE[cand.kind]}: ${b.sharedCreators.slice(0, 2).join(", ")}`);
  if (b.sharedGenres.length && !b.crossCategory) r.push(`Géneros en común: ${b.sharedGenres.slice(0, 3).join(", ")}`);
  if (b.sharedThemes.length) r.push(`Atmósfera de ${joinThemes(b.sharedThemes)}`);
  if (b.sharedKeywords.length) r.push(`Temas compartidos: ${b.sharedKeywords.slice(0, 3).join(", ")}`);
  if (b.sharedCast.length) r.push(`Con ${b.sharedCast.join(", ")}`);
  if (b.sameEra && cand.year) r.push(`De la misma época (años ${String(Math.floor(cand.year / 10) * 10).slice(-2)})`);
  if (b.sameLanguage && cand.language && seed.language !== "en") r.push("En el mismo idioma original");
  if (profileHit?.length) r.push(`Encaja con tu perfil: ${profileHit.slice(0, 2).join(", ")}`);
  return r;
}

export function explain(b: Breakdown, seed: ContentItem, cand: ContentItem, tier: Tier): string {
  const noun = NOUN[cand.kind];
  const parts: string[] = [];
  if (b.sharedThemes.length) parts.push(`comparte elementos de ${joinThemes(b.sharedThemes)}`);
  else if (b.sharedGenres.length) parts.push(`comparte los géneros ${b.sharedGenres.slice(0, 2).join(" y ").toLowerCase()}`);
  if (b.sharedCreators.length) parts.push(`tiene el mismo ${CREATOR_ROLE[cand.kind]} (${b.sharedCreators[0]})`);
  if (b.sharedKeywords.length && !b.sharedThemes.length) parts.push(`aborda temas como ${b.sharedKeywords.slice(0, 2).join(" y ")}`);
  if (b.sameEra && parts.length < 2) parts.push("pertenece a la misma época");
  if (isVirtual(seed)) {
    return parts.length
      ? `Te recomendamos ${noun} porque ${parts.join(" y ")}, en sintonía con ${seed.title}.`
      : `Un desvío deliberado: ${noun} se sale de lo habitual, pero puede abrirte un camino nuevo.`;
  }
  if (b.crossCategory && parts.length) {
    return `Te recomendamos ${noun} porque, aunque es de ${CATEGORY_LABEL[cand.category].toLowerCase()}, ${parts.join(" y ")} con «${seed.title}».`;
  }
  if (!parts.length) {
    return tier === "unexpected"
      ? `Un desvío deliberado: ${noun} se aleja de «${seed.title}», pero conecta con tus gustos de forma inesperada.`
      : `Te recomendamos ${noun} por su cercanía con «${seed.title}».`;
  }
  return `Te recomendamos ${noun} porque ${parts.join(" y ")} con «${seed.title}».`;
}

export interface RankOptions {
  profile?: TasteProfile | null;
  exclude?: Set<string>;
  limit?: number;
  /** Fraction of results reserved for unexpected discoveries (0..0.5). */
  serendipity?: number;
}

/** Rank candidates against a seed, attaching tier + explanation. Pure & deterministic. */
export function rank(seed: ContentItem, candidates: ContentItem[], opts: RankOptions = {}): Recommendation[] {
  const { profile, exclude, limit = 24, serendipity = 0.15 } = opts;
  const fs = extractFeatures(seed);
  const seen = new Set<string>([seed.ref]);
  const scored: Recommendation[] = [];

  for (const cand of candidates) {
    if (seen.has(cand.ref) || exclude?.has(cand.ref)) continue;
    seen.add(cand.ref);
    const fc = extractFeatures(cand);
    const b = similarity(seed, cand, fs, fc);
    const aff = profile ? affinity(cand, profile, fc) : { score: 0, hits: [] as string[] };
    // Profile affinity nudges the score but never dominates it; dislikes push down.
    const score = Math.max(0, Math.min(1, b.score + aff.score * 0.12));
    const tier = tierFor(score);
    scored.push({
      item: cand,
      score: Math.round(score * 1000) / 1000,
      tier,
      reasons: reasonsFor(b, seed, cand, aff.hits),
      explanation: explain(b, seed, cand, tier),
    });
  }

  scored.sort((a, b) => b.score - a.score || (b.item.rating ?? 0) - (a.item.rating ?? 0));

  // Reserve room for genuine "unexpected" picks: low overlap but at least one shared thread.
  const unexpectedSlots = Math.round(limit * Math.min(0.5, Math.max(0, serendipity)));
  const main = scored.filter((r) => r.tier !== "unexpected").slice(0, limit - unexpectedSlots);
  const surprises = scored
    .filter((r) => r.tier === "unexpected" && r.reasons.length > 0)
    .slice(0, unexpectedSlots + (limit - unexpectedSlots - main.length));
  return [...main, ...surprises];
}

export interface MatchResult {
  score: number;
  tier: Tier;
  levelLabel: string;
  sharedThemes: string[];
  sharedGenres: string[];
  sharedKeywords: string[];
  sharedCreators: string[];
  onlyA: string[];
  onlyB: string[];
  yearGap: number | null;
  affinityA: number;
  affinityB: number;
  preferred: "a" | "b" | null;
  summary: string;
}

/** MOOD MATCH: symmetric comparison of two items (any category). */
export function compare(a: ContentItem, b: ContentItem, profile?: TasteProfile | null): MatchResult {
  const fa = extractFeatures(a);
  const fb = extractFeatures(b);
  const ab = similarity(a, b, fa, fb);
  const ba = similarity(b, a, fb, fa);
  const score = Math.round(((ab.score + ba.score) / 2) * 1000) / 1000;
  const tier = tierFor(score);
  const themeLabels = (s: Set<Theme>) => [...s].map((t) => THEME_LABEL[t]);
  const onlyA = themeLabels(fa.themes).filter((t) => !themeLabels(fb.themes).includes(t));
  const onlyB = themeLabels(fb.themes).filter((t) => !themeLabels(fa.themes).includes(t));
  const affA = profile ? affinity(a, profile, fa).score : 0;
  const affB = profile ? affinity(b, profile, fb).score : 0;
  const preferred = profile && Math.abs(affA - affB) > 0.02 ? (affA > affB ? "a" : "b") : null;
  const levels: Record<Tier, string> = {
    "very-close": "Almas gemelas",
    similar: "Muy compatibles",
    related: "Parientes lejanos",
    unexpected: "Mundos distintos",
  };
  const shared = ab.sharedThemes.length ? `Comparten ${joinThemes(ab.sharedThemes)}` : "Apenas comparten rasgos";
  const pref = preferred ? ` «${preferred === "a" ? a.title : b.title}» encaja mejor con tu perfil.` : "";
  return {
    score,
    tier,
    levelLabel: levels[tier],
    sharedThemes: ab.sharedThemes.map((t) => THEME_LABEL[t]),
    sharedGenres: ab.sharedGenres,
    sharedKeywords: ab.sharedKeywords,
    sharedCreators: ab.sharedCreators,
    onlyA,
    onlyB,
    yearGap: a.year && b.year ? Math.abs(a.year - b.year) : null,
    affinityA: Math.round(affA * 100) / 100,
    affinityB: Math.round(affB * 100) / 100,
    preferred,
    summary: `${shared}.${pref}`,
  };
}

/** Dominant themes of an item, for cross-category queries. */
export function dominantThemes(item: ContentItem, max = 4): Theme[] {
  return [...extractFeatures(item).themes].slice(0, max);
}
