/**
 * Semantic analysis of a work: verified metadata in, an interpretable vector out.
 *
 * Inputs are ONLY verified data from the providers (genres, subjects/tags, Wikidata genres and
 * main subjects, synopsis text, Deezer tempo). Every dimension keeps the labels that produced it
 * (`ev`), so each inference is traceable. Nothing here invents metadata; when the inputs are thin
 * the confidence drops instead of guessing.
 */
import type { ContentItem } from "@/types/content";
import { normText } from "./text";
import { musicFamilies } from "./music-genres";
import { LEXICON, soundFromNumbers, type LexRule } from "./lexicon";
import { EXPERIENCES, facetOf, FACETS, type Experience, type Facet } from "./vocab";

export const ANALYZER = "lexicon-v1";

export interface WorkSemantics {
  ref: string;
  category: ContentItem["category"];
  /** dimension → intensity 0..1 (sparse). */
  v: Record<string, number>;
  /** dimension → verified labels that produced it (max 3). */
  ev: Record<string, string[]>;
  /** Experiences inferred from the vector (never read directly from metadata). */
  exp: Partial<Record<Experience, number>>;
  genres: string[];
  /** Music only: genre families (key ideas, see music-genres.ts), strongest first. */
  families?: string[];
  /** Music only: the verified genre labels behind the families, most specific first. */
  styles?: string[];
  creators: string[];
  /** 0..1: how much verified evidence the vector rests on. */
  confidence: number;
  sources: { labels: number; tags: number; text: boolean; numeric: boolean };
  analyzer: string;
}

/** Accent-free lower case, keeping & and - (so "r&b", "lo-fi", "post-rock" survive). */
export { normText } from "./text";

type Compiled = { idx: number; rule: LexRule; dims: [string, number][]; res: { cue: string; re: RegExp }[] };

const COMPILED: Compiled[] = LEXICON.map((rule, idx) => ({
  idx,
  rule,
  dims: rule.dims.split(/\s+/).map((p) => {
    const [d, w] = p.split(":");
    return [d, Number(w)] as [string, number];
  }),
  res: rule.cues.map((c) => {
    const cue = normText(c);
    const esc = cue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Short cues match whole words only ("pop" ≠ "population"); longer ones may be stems ("melanchol").
    const whole = cue.length <= 5;
    return { cue, re: new RegExp(`(^|[^a-z0-9])(${esc})${whole ? "(?=[^a-z0-9]|$)" : ""}`, "g") };
  }),
}));

/** Words that only count weakly inside free text (they are common in any synopsis). */
const WEAK_IN_TEXT = new Set([
  "time", "tiempo", "home", "hogar", "city", "ciudad", "night", "noche", "love", "amor", "family", "familia", "friends", "amigos",
  "death", "muerte", "war", "guerra", "power", "poder", "social", "dream", "sueno", "art", "arte", "artist", "artista", "writer",
  "escritor", "musician", "musico", "student", "padre", "madre", "father", "mother", "fe", "mar", "sea", "god", "dios", "dark",
  "oscuro", "oscura", "fear", "miedo", "secret", "secreto", "viaje", "journey", "travel", "party", "fiesta", "fun", "joy", "happy",
  "feliz", "warm", "lento", "lenta", "giro", "coral", "culto", "campo", "cine", "teatro", "class", "loss", "perdida", "history", "historia",
]);
const NEGATORS = /(^|\s)(no|not|never|without|sin|nunca|ni|nor|lacks?)\s+(\S+\s+){0,2}$/;

interface Hit { dim: string; w: number; label: string; rule: number }

/** All lexicon hits in one string; longer cue matches swallow the shorter ones inside them. */
function matchString(raw: string, sourceWeight: number, isText: boolean): Hit[] {
  const s = normText(raw);
  if (!s) return [];
  const spans: { start: number; end: number; c: Compiled; cue: string }[] = [];
  for (const c of COMPILED) {
    if (isText && c.rule.text === false) continue;
    for (const { cue, re } of c.res) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(s))) {
        const start = m.index + m[1].length;
        const end = start + m[2].length;
        if (isText && NEGATORS.test(s.slice(Math.max(0, start - 40), start))) continue;
        spans.push({ start, end, c, cue });
        if (!isText) break; // one hit per cue per label is enough
      }
    }
  }
  const kept = spans.filter((a) => !spans.some((b) => b !== a && b.end - b.start > a.end - a.start && b.start <= a.start && b.end >= a.end));
  const hits: Hit[] = [];
  const label = isText ? null : raw.trim();
  for (const k of kept) {
    const weak = isText && WEAK_IN_TEXT.has(k.cue) ? 0.45 : 1;
    for (const [dim, w] of k.c.dims) hits.push({ dim, w: w * sourceWeight * weak, label: label ?? `“${k.cue}”`, rule: k.c.idx });
  }
  return hits;
}

/** Sentences of a synopsis worth reading (Latin-script only: the lexicon is English/Spanish). */
function textChunks(text?: string | null) {
  if (!text) return [];
  const t = text.slice(0, 1600);
  const latin = (t.match(/[a-zA-ZÀ-ÿ]/g)?.length ?? 0) / Math.max(1, t.replace(/\s/g, "").length);
  if (latin < 0.6) return [];
  return t.split(/(?<=[.!?;])\s+/).filter((x) => x.length > 12);
}

export interface AnalyzeInput {
  item: Pick<ContentItem, "ref" | "category" | "kind" | "genres" | "keywords" | "creators" | "description" | "meta">;
  /** Extra verified labels (Wikidata genres / main subjects in English, artist genres…). */
  tags?: string[];
}

export function analyze({ item, tags = [] }: AnalyzeInput): WorkSemantics {
  // dim → rule → strongest weight. The same concept seen twice ("Crime" and "Crimen", or a subject
  // repeated in genres and keywords) counts once; different concepts reinforce each other.
  const contributions = new Map<string, Map<number, number>>();
  const evidence = new Map<string, Map<string, number>>();
  const push = (h: Hit) => {
    const byRule = contributions.get(h.dim) ?? new Map<number, number>();
    byRule.set(h.rule, Math.max(byRule.get(h.rule) ?? 0, h.w));
    contributions.set(h.dim, byRule);
    const e = evidence.get(h.dim) ?? new Map<string, number>();
    e.set(h.label, Math.max(e.get(h.label) ?? 0, h.w));
    evidence.set(h.dim, e);
  };

  const labels = [...new Set([...item.genres, ...item.keywords].map((x) => x.trim()).filter(Boolean))];
  const tagSet = [...new Set(tags.map((x) => x.trim()).filter(Boolean))];
  // Library subjects (Open Library / Google Books) are cataloguing terms: useful but noisier than genres.
  const labelWeight = item.category === "books" ? 0.75 : 1;
  labels.forEach((l, i) => matchString(l, (i < item.genres.length ? 1 : 0.9) * labelWeight, false).forEach(push));
  tagSet.forEach((l) => matchString(l, 1, false).forEach(push));
  const chunks = textChunks(item.description);
  chunks.forEach((c) => matchString(c, 0.5, true).forEach(push));

  const numeric = soundFromNumbers(item.meta as Record<string, unknown> | undefined);
  for (const [dim, w] of Object.entries(numeric)) push({ dim, w, label: `${Math.round(Number(item.meta?.bpm))} BPM`, rule: -1 });

  // Noisy-OR: independent pieces of evidence reinforce each other but never exceed 1.
  const v: Record<string, number> = {};
  for (const [dim, byRule] of contributions) {
    const ws = [...byRule.values()];
    // Screen and book works cannot carry sound dimensions, and vice versa.
    if (dim.startsWith("frm.") && (item.category === "music") !== isSound(dim)) continue;
    const val = 1 - ws.reduce((p, w) => p * (1 - Math.min(0.98, Math.max(0, w))), 1);
    if (val >= 0.08) v[dim] = Math.round(val * 1000) / 1000;
  }
  const ev: Record<string, string[]> = {};
  for (const dim of Object.keys(v)) {
    ev[dim] = [...(evidence.get(dim) ?? new Map())].sort((a, b) => b[1] - a[1]).map(([l]) => l).slice(0, 3);
  }

  const facetsCovered = new Set(Object.keys(v).map(facetOf)).size;
  const labelHits = labels.length + tagSet.length;
  // Confidence grows with independent verified sources and with how many facets they cover.
  const sourceScore = Math.min(1, (Math.min(labelHits, 8) / 8) * 0.5 + (tagSet.length ? 0.2 : 0) + (chunks.length ? 0.15 : 0) + (Object.keys(numeric).length ? 0.05 : 0));
  const confidence = Math.round(Math.min(1, sourceScore * 0.6 + (facetsCovered / FACETS.length) * 0.4) * 100) / 100;

  const fam = item.category === "music" ? musicFamilies(item.genres, tagSet) : null;

  return {
    ref: item.ref,
    category: item.category,
    ...(fam ? { families: fam.families, styles: fam.styles } : {}),
    v,
    ev,
    exp: experiences(v),
    genres: [...new Set(item.genres.map(normText).filter(Boolean))],
    creators: [...new Set(item.creators.map(normText).filter(Boolean))],
    confidence: Object.keys(v).length ? confidence : 0,
    sources: { labels: labels.length, tags: tagSet.length, text: chunks.length > 0, numeric: Object.keys(numeric).length > 0 },
    analyzer: ANALYZER,
  };
}

const SOUND_DIMS = new Set([
  "acoustic", "electronic", "orchestral", "guitar", "piano", "synth", "vocal-focus", "lush-production", "sparse", "slow-tempo",
  "mid-tempo", "fast-tempo", "high-energy", "low-energy", "danceable", "reverb", "rhythmic", "lyrical",
]);
const isSound = (dim: string) => SOUND_DIMS.has(dim.slice(4));

/** Experiences are a second-order reading of the vector: what the work is good FOR. */
export function experiences(v: Record<string, number>): Partial<Record<Experience, number>> {
  const g = (d: string) => v[d] ?? 0;
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const sorted = (xs: number[]) => [...xs].sort((a, b) => b - a);
  // Intensity = high arousal (tension, anger, euphoria, anxiety, grief); quiet melancholy is not intense.
  const strong = sorted([0.6 * g("emo.sadness"), g("emo.euphoria"), g("emo.anger"), g("emo.tension"), g("emo.anxiety")]);
  const calm = Math.max(g("emo.tranquility"), g("frm.low-energy"), g("frm.slow-tempo"), g("atm.contemplative"));
  const raw: Record<Experience, number> = {
    reflect: clamp(0.5 * g("emo.introspection") + 0.3 * g("atm.contemplative") + 0.35 * g("thm.existential") + 0.15 * g("frm.symbolic")),
    unwind: clamp(0.5 * g("emo.tranquility") + 0.35 * g("atm.cozy") + 0.3 * g("emo.humor") + 0.2 * g("emo.happiness") - 0.45 * g("emo.tension") - 0.3 * g("atm.unsettling")),
    identify: clamp(0.3 * g("frm.character-driven") + 0.35 * g("thm.growing-up") + 0.35 * g("thm.identity") + 0.3 * g("emo.loneliness") + 0.2 * g("atm.intimate") + 0.2 * g("frm.lyrical")),
    remember: clamp(0.6 * g("emo.nostalgia") + 0.45 * g("thm.memory") + 0.25 * g("sty.retro")),
    tension: clamp(0.6 * g("emo.tension") + 0.35 * g("emo.anxiety") + 0.3 * g("atm.unsettling")),
    inspire: clamp(0.6 * g("emo.inspiration") + 0.4 * g("emo.hope") + 0.3 * g("emo.wonder")),
    perspectives: clamp(0.35 * g("sty.experimental") + 0.35 * g("thm.society") + 0.3 * g("atm.surreal") + 0.25 * g("sty.avant-garde") + 0.2 * g("thm.existential") + 0.2 * g("frm.genre-bending")),
    intense: clamp(0.7 * strong[0] + 0.3 * strong[1] + 0.2 * g("frm.high-energy") - 0.35 * calm),
  };
  const out: Partial<Record<Experience, number>> = {};
  for (const e of EXPERIENCES) if (raw[e] >= 0.25) out[e] = Math.round(raw[e] * 100) / 100;
  return out;
}

/** Strongest dimensions, optionally limited to some facets. */
export function topDims(s: Pick<WorkSemantics, "v">, n = 5, facets?: Facet[]) {
  return Object.entries(s.v)
    .filter(([d]) => !facets || facets.includes(facetOf(d)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([d, w]) => ({ dim: d, w }));
}
