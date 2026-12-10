/**
 * Multidimensional similarity between two analyzed works.
 *
 * score = Σ weight(facet) · sim(facet) / Σ weight(available facets)
 *
 *  - Each facet is compared with cosine similarity, shrunk by how much intensity the two works
 *    actually share (one weak common tag must not look like a deep match).
 *  - Facets missing on either side are left out of the average and lower the confidence.
 *  - Depth gate: if fewer than two core facets agree, the score is capped, so a shared genre or
 *    a shared person can never produce a high recommendation on its own.
 *  - Shared creators are worth at most their weight (5% by default): never the main criterion.
 *
 * The number is a ranking signal with a confidence, not an objective measure of similarity.
 */
import type { Category } from "@/types/content";
import { normText } from "./text";
import type { WorkSemantics } from "./analyze";
import { facetOf, FACETS, isSoundDim, type Facet } from "./vocab";

export type WeightKey = Facet | "genre" | "creators";
export type Weights = Record<WeightKey, number>;

/** Base weights from the product spec (sum = 1). */
export const BASE_WEIGHTS: Weights = { emo: 0.25, atm: 0.2, thm: 0.2, sty: 0.15, frm: 0.1, genre: 0.05, creators: 0.05 };

/** Per-category adaptation: music leans on sound and atmosphere, books on themes and style. */
export const CATEGORY_WEIGHTS: Record<Category | "cross", Partial<Weights>> = {
  // Music: genre families are a real guide to what a song sounds like, so they weigh a bit more.
  music: { emo: 0.24, atm: 0.2, thm: 0.1, sty: 0.14, frm: 0.16, genre: 0.11, creators: 0.05 },
  movies: { emo: 0.24, atm: 0.21, thm: 0.2, sty: 0.14, frm: 0.11, genre: 0.05, creators: 0.05 },
  series: { emo: 0.23, atm: 0.18, thm: 0.2, sty: 0.12, frm: 0.17, genre: 0.05, creators: 0.05 },
  books: { emo: 0.23, atm: 0.15, thm: 0.25, sty: 0.17, frm: 0.1, genre: 0.05, creators: 0.05 },
  // Across categories genres and people do not translate; meaning, feeling and atmosphere do.
  cross: { emo: 0.32, atm: 0.27, thm: 0.24, sty: 0.17, frm: 0, genre: 0, creators: 0 },
};

/** Optional override, e.g. MOOD_SIMILARITY_WEIGHTS='{"emo":0.3,"creators":0}' (server env, for experiments). */
function envWeights(): Partial<Weights> {
  try {
    const raw = typeof process !== "undefined" ? process.env.MOOD_SIMILARITY_WEIGHTS : undefined;
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Weights> = {};
    for (const k of [...FACETS, "genre", "creators"] as WeightKey[]) {
      const n = Number(parsed[k]);
      if (Number.isFinite(n) && n >= 0) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

const SCREEN = new Set<Category>(["movies", "series"]);

export function weightsFor(a: Category, b: Category, user?: Partial<Record<Facet, number>>): Weights {
  const sameFamily = a === b || (SCREEN.has(a) && SCREEN.has(b));
  const key = a === b ? a : sameFamily ? a : "cross";
  const w: Weights = { ...BASE_WEIGHTS, ...CATEGORY_WEIGHTS[key], ...envWeights() };
  // Narrative form transfers between screen and books; sound only between music.
  if (key === "cross" && a !== "music" && b !== "music") w.frm = 0.08;
  if (user) for (const f of FACETS) w[f] *= user[f] ?? 1;
  return w;
}

function facetVector(s: WorkSemantics, f: Facet, soundOnly?: boolean) {
  const out: Record<string, number> = {};
  for (const [d, x] of Object.entries(s.v)) {
    if (facetOf(d) !== f) continue;
    if (f === "frm" && soundOnly !== undefined && isSoundDim(d) !== soundOnly) continue;
    out[d] = x;
  }
  return out;
}

/** Cosine similarity shrunk by shared mass: Σ min(a, b). */
export function facetSimilarity(a: Record<string, number>, b: Record<string, number>) {
  const keys = Object.keys(a);
  if (!keys.length || !Object.keys(b).length) return { sim: 0, available: false, shared: [] as string[] };
  let dot = 0, na = 0, nb = 0, mass = 0;
  const shared: [string, number][] = [];
  for (const [k, x] of Object.entries(a)) {
    na += x * x;
    const y = b[k];
    if (y) {
      dot += x * y;
      const m = Math.min(x, y);
      mass += m;
      if (m >= 0.25) shared.push([k, m]);
    }
  }
  for (const y of Object.values(b)) nb += y * y;
  const cos = dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
  const support = 1 - Math.exp(-mass / 0.55);
  return { sim: cos * support, available: true, shared: shared.sort((p, q) => q[1] - p[1]).map(([k]) => k) };
}

export interface SimilarityResult {
  score: number;
  confidence: number;
  facets: Partial<Record<WeightKey, number>>;
  /** Dimensions both works carry strongly, best first. */
  shared: string[];
  /** Strong dimensions of the candidate that the seed lacks: how it differs. */
  differs: string[];
  sharedCreators: string[];
  sharedGenres: string[];
  /** Music genre families both songs belong to. */
  sharedFamilies: string[];
  crossCategory: boolean;
  /** Number of core facets (emo/atm/thm/sty/frm) that genuinely agree. */
  depth: number;
  /** 0..1 clash of tone (light vs heavy). */
  conflict: number;
}

const CORE_AGREE = 0.32;

const LIGHT = ["emo.humor", "emo.happiness", "atm.cozy"];
const HEAVY = ["atm.unsettling", "atm.dark", "emo.anxiety", "emo.sadness", "emo.tension"];
/** 0..1: how strongly one work is light where the other is heavy (and lacks the lightness). */
export function tonalConflict(a: WorkSemantics, b: WorkSemantics) {
  const g = (s: WorkSemantics, d: string) => s.v[d] ?? 0;
  let worst = 0;
  for (const [x, y] of [[a, b], [b, a]] as const) {
    const light = Math.max(...LIGHT.map((d) => g(x, d)));
    const lightOther = Math.max(...LIGHT.map((d) => g(y, d)));
    const heavy = Math.max(...HEAVY.map((d) => g(y, d)));
    if (lightOther < 0.25) worst = Math.max(worst, Math.min(light, heavy));
  }
  return worst;
}

export function compareWorks(a: WorkSemantics, b: WorkSemantics, userFacetWeights?: Partial<Record<Facet, number>>): SimilarityResult {
  const w = weightsFor(a.category, b.category, userFacetWeights);
  const cross = a.category !== b.category;
  const bothMusic = a.category === "music" && b.category === "music";
  const noMusic = a.category !== "music" && b.category !== "music";
  const facets: Partial<Record<WeightKey, number>> = {};
  let num = 0, den = 0, depth = 0, coreAvail = 0, coreTotal = 0;
  const shared: string[] = [];

  for (const f of FACETS) {
    if (!w[f]) continue;
    coreTotal += w[f];
    // Form compares sound with sound and narrative with narrative.
    const sound = f === "frm" ? (bothMusic ? true : noMusic ? false : undefined) : undefined;
    if (f === "frm" && sound === undefined) continue;
    const r = facetSimilarity(facetVector(a, f, sound), facetVector(b, f, sound));
    if (!r.available) continue;
    facets[f] = Math.round(r.sim * 1000) / 1000;
    num += w[f] * r.sim;
    den += w[f];
    coreAvail += w[f];
    if (r.sim >= CORE_AGREE) depth++;
    shared.push(...r.shared.slice(0, 3));
  }

  const sharedGenres = a.genres.filter((g) => b.genres.includes(g));
  // Only the main families count (an artist can carry many genres in Wikidata).
  const fa = (a.families ?? []).slice(0, 2), fb = (b.families ?? []).slice(0, 2);
  const sharedFamilies = fa.filter((f) => fb.includes(f));
  if (w.genre && fa.length && fb.length) {
    // Music: genre families (dream pop ≈ shoegaze ≈ slowcore) plus exact verified styles.
    const sa = (a.styles ?? []).map(normText), sb = (b.styles ?? []).map(normText);
    const exact = sa.filter((x) => sb.includes(x)).length / Math.max(1, Math.min(sa.length, sb.length));
    // The main family counts double: two songs whose MAIN families match are closer than a side overlap.
    const main = fa[0] === fb[0] ? 1 : sharedFamilies.length ? 0.6 : 0;
    const g = Math.min(1, 0.7 * main + 0.3 * exact);
    facets.genre = Math.round(g * 1000) / 1000;
    num += w.genre * g;
    den += w.genre;
  } else if (w.genre && a.genres.length && b.genres.length) {
    const g = sharedGenres.length / Math.min(a.genres.length, b.genres.length);
    facets.genre = Math.round(g * 1000) / 1000;
    num += w.genre * g;
    den += w.genre;
  }
  const sharedCreators = a.creators.filter((c) => b.creators.includes(c));
  if (w.creators && a.creators.length && b.creators.length) {
    const c = sharedCreators.length ? 1 : 0;
    facets.creators = c;
    num += w.creators * c;
    den += w.creators;
  }

  let score = den ? num / den : 0;
  // Tonal conflict: a light comedy and an unsettling or grieving work may share a topic (a crime,
  // a romance) but not an experience. The stronger the clash, the lower the score.
  const conflict = tonalConflict(a, b);
  score *= 1 - 0.4 * conflict;
  // Depth gate against superficial matches.
  if (depth === 0) score = Math.min(score, 0.22);
  else if (depth === 1) score = Math.min(score, 0.45);

  const strongB = Object.entries(b.v).filter(([d, x]) => x >= 0.5 && (a.v[d] ?? 0) < 0.15 && !d.startsWith("frm."));
  const coverage = coreTotal ? coreAvail / coreTotal : 0;
  const confidence = Math.round(Math.min(a.confidence, b.confidence) * (0.4 + 0.6 * coverage) * 100) / 100;

  return {
    score: Math.round(Math.max(0, Math.min(1, score)) * 1000) / 1000,
    confidence,
    facets,
    shared: [...new Set(shared)].sort((x, y) => Math.min(b.v[y] ?? 0, a.v[y] ?? 0) - Math.min(b.v[x] ?? 0, a.v[x] ?? 0)).slice(0, 6),
    differs: strongB.sort((p, q) => q[1] - p[1]).map(([d]) => d).slice(0, 3),
    sharedCreators,
    sharedGenres,
    sharedFamilies,
    crossCategory: cross,
    depth,
    conflict: Math.round(conflict * 100) / 100,
  };
}

export const confidenceLevel = (c: number): "low" | "medium" | "high" => (c < 0.4 ? "low" : c < 0.65 ? "medium" : "high");
