/**
 * Learned semantic taste: what a person responds to, as a vector over MOOD's dimensions.
 *
 *  - Every signal (favorite, rating, feedback) contributes the work's semantic vector,
 *    weighted by the kind of signal and decayed by age (half-life ~120 days).
 *  - Shrinkage: strength = n / (n + 4). One interaction moves the profile a little; it takes a
 *    pattern of interactions to make a preference strong. Nothing is permanent.
 *  - "What I liked" aspects re-weight facets (atmosphere, story, sound…) for that person.
 *  - Negative signals build a separate vector that pushes similar works down.
 */
import { facetOf, FACETS, type Facet } from "./vocab";

export type FeedbackAction = "interested" | "not_for_me" | "known" | "more_like" | "different" | "explain" | "saved" | "aspects";
export const ASPECTS = ["atmosphere", "feeling", "story", "aesthetic", "sound", "characters", "depth", "creativity"] as const;
export type Aspect = (typeof ASPECTS)[number];

/** Which facets each "what I liked" aspect speaks to. */
export const ASPECT_FACETS: Record<Aspect, Facet[]> = {
  atmosphere: ["atm"],
  feeling: ["emo"],
  story: ["frm", "thm"],
  aesthetic: ["atm", "sty"],
  sound: ["frm", "sty"],
  characters: ["frm", "thm"],
  depth: ["thm", "emo"],
  creativity: ["sty"],
};

export const ACTION_WEIGHT: Record<FeedbackAction, number> = {
  saved: 2,
  more_like: 2.2,
  interested: 1.2,
  aspects: 1.5,
  known: 0.4, // knowing it is mild evidence of taste, mostly a "don't show again"
  explain: 0,
  different: -0.3, // "show me something different": a nudge away, plus more exploration
  not_for_me: -1.6,
};

export interface TasteSignal {
  vector: Record<string, number>;
  weight: number;
  at?: string | number | Date | null;
  liked?: string[];
  disliked?: string[];
  creators?: string[];
}

export interface SemanticTaste {
  pos: Record<string, number>;
  neg: Record<string, number>;
  /** Per-facet multipliers learned from "what I liked" answers (≈0.8–1.6). */
  facetWeights: Record<Facet, number>;
  /** 0..1, how much the profile should influence ranking. */
  strength: number;
  signals: number;
  /** 0..0.5, extra exploration asked for with "show me something different". */
  exploration: number;
  knownCreators: string[];
}

const HALF_LIFE_DAYS = 120;
const decay = (at?: TasteSignal["at"]) => {
  if (!at) return 1;
  const days = (Date.now() - new Date(at).getTime()) / 86_400_000;
  return Number.isFinite(days) && days > 0 ? Math.pow(0.5, days / HALF_LIFE_DAYS) : 1;
};

export function buildSemanticTaste(signals: TasteSignal[], differentCount = 0): SemanticTaste {
  const pos: Record<string, number> = {};
  const neg: Record<string, number> = {};
  let posMass = 0, negMass = 0;
  const aspectVotes: Record<Facet, number> = { emo: 0, atm: 0, thm: 0, sty: 0, frm: 0 };
  const creators = new Map<string, number>();
  let n = 0;

  for (const s of signals) {
    const w = s.weight * decay(s.at);
    if (!w || !s.vector || !Object.keys(s.vector).length) continue;
    n++;
    const target = w > 0 ? pos : neg;
    for (const [d, x] of Object.entries(s.vector)) target[d] = (target[d] ?? 0) + Math.abs(w) * x;
    if (w > 0) posMass += w;
    else negMass += -w;
    for (const a of s.liked ?? []) for (const f of ASPECT_FACETS[a as Aspect] ?? []) aspectVotes[f] += 1;
    for (const a of s.disliked ?? []) for (const f of ASPECT_FACETS[a as Aspect] ?? []) aspectVotes[f] -= 0.5;
    if (w > 0) for (const c of s.creators ?? []) creators.set(c, (creators.get(c) ?? 0) + 1);
  }
  const normalize = (rec: Record<string, number>, mass: number) => {
    for (const k of Object.keys(rec)) {
      rec[k] = Math.round((rec[k] / Math.max(1, mass)) * 1000) / 1000;
      if (rec[k] < 0.03) delete rec[k];
    }
  };
  normalize(pos, posMass);
  normalize(neg, negMass);

  const totalVotes = Object.values(aspectVotes).reduce((a, b) => a + Math.abs(b), 0);
  const facetWeights = Object.fromEntries(
    FACETS.map((f) => [f, totalVotes ? Math.max(0.8, Math.min(1.6, 1 + (aspectVotes[f] / totalVotes) * 1.2)) : 1]),
  ) as Record<Facet, number>;

  return {
    pos,
    neg,
    facetWeights,
    strength: Math.round((n / (n + 4)) * 100) / 100,
    signals: n,
    exploration: Math.min(0.5, differentCount * 0.08),
    knownCreators: [...creators.keys()],
  };
}

function cosine(a: Record<string, number>, b: Record<string, number>) {
  let dot = 0, na = 0, nb = 0;
  for (const [k, x] of Object.entries(a)) {
    na += x * x;
    if (b[k]) dot += x * b[k];
  }
  for (const y of Object.values(b)) nb += y * y;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Affinity of a work to the learned taste in [-1, 1], already scaled by the profile's strength. */
export function semanticAffinity(vector: Record<string, number>, t: SemanticTaste | null | undefined) {
  if (!t || !t.signals) return { score: 0, hits: [] as string[] };
  const weighted = (rec: Record<string, number>) =>
    Object.fromEntries(Object.entries(rec).map(([d, x]) => [d, x * (t.facetWeights[facetOf(d)] ?? 1)]));
  const v = weighted(vector);
  const p = cosine(v, weighted(t.pos));
  const q = Object.keys(t.neg).length ? cosine(v, weighted(t.neg)) : 0;
  const hits = Object.entries(vector)
    .filter(([d, x]) => x >= 0.4 && (t.pos[d] ?? 0) >= 0.25)
    .sort((a, b) => (t.pos[b[0]] ?? 0) - (t.pos[a[0]] ?? 0))
    .map(([d]) => d)
    .slice(0, 3);
  return { score: Math.max(-1, Math.min(1, (p - 0.7 * q) * t.strength)), hits };
}

/** The person's strongest dimensions (for profile pages and discovery seeds). */
export function topTaste(t: SemanticTaste, n = 8) {
  return Object.entries(t.pos)
    .filter(([d]) => !(t.neg[d] > t.pos[d]))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([dim, w]) => ({ dim, w }));
}
