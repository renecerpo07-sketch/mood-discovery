import "server-only";
/**
 * Semantic recommendation pipeline (server):
 *   1. enrich  — fetch extra VERIFIED labels (Wikidata artist genres by Deezer id, film genres /
 *                main subjects / movements) for the seed and every candidate, in batched calls;
 *   2. analyze — turn verified metadata into interpretable vectors (analyze.ts);
 *   3. compare — multidimensional similarity with confidence (similarity.ts);
 *   4. learn   — blend in the person's learned semantic taste (taste.ts);
 *   5. diversify and explain.
 */
import type { ContentItem, Recommendation, Tier } from "@/types/content";
import { artistGenresByDeezerIds, filmTags, seriesTagsByTvmazeIds } from "@/lib/providers/wikidata";
import { serverT } from "@/lib/i18n-request";
import { listJoin } from "@/lib/recommendations/labels";
import { analyze, topDims, type WorkSemantics } from "./analyze";
import { compareWorks, confidenceLevel, type SimilarityResult } from "./similarity";
import { semanticAffinity, type SemanticTaste } from "./taste";
import { dimKey, experienceKey, type Experience } from "./vocab";
import { normText } from "./analyze";
import { persistSemantics } from "./store";
import { THEME_SEM } from "./engine-maps";

export { THEME_SEM } from "./engine-maps";

export const isVirtualRef = (ref: string) => ref.startsWith("mood:");

/** Semantics of a virtual seed (a mood, a taste, a profile): built from theme ids, confidence medium. */
export function virtualSemantics(item: ContentItem, extra?: Record<string, number>): WorkSemantics {
  const v: Record<string, number> = { ...(extra ?? {}) };
  for (const k of item.keywords) {
    for (const p of (THEME_SEM[k] ?? "").split(/\s+/).filter(Boolean)) {
      const [d, w] = p.split(":");
      v[d] = Math.max(v[d] ?? 0, Number(w));
    }
  }
  return { ref: item.ref, category: item.category, v, ev: {}, exp: {}, genres: [], creators: [], confidence: 0.6, sources: { labels: item.keywords.length, tags: 0, text: false, numeric: false }, analyzer: "mood-seed" };
}

/** Fetch verified English labels for a batch of items (one Wikidata call per provider batch). */
export async function verifiedTags(items: ContentItem[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  const deezerIds = new Map<string, string[]>(); // artistId → refs
  const films: string[] = [];
  const shows: string[] = [];
  for (const i of items) {
    if (i.provider === "deezer") {
      const id = i.kind === "artist" ? i.providerId : (i.meta?.artistId as string | undefined);
      if (id) deezerIds.set(id, [...(deezerIds.get(id) ?? []), i.ref]);
    }
    if (i.provider === "wikidata" && i.kind === "movie") films.push(i.providerId);
    if (i.provider === "tvmaze") shows.push(i.providerId);
  }
  const [artists, filmMap, showMap] = await Promise.all([
    deezerIds.size ? artistGenresByDeezerIds([...deezerIds.keys()]).catch(() => new Map()) : Promise.resolve(new Map()),
    films.length ? filmTags(films).catch(() => new Map<string, string[]>()) : Promise.resolve(new Map<string, string[]>()),
    shows.length ? seriesTagsByTvmazeIds(shows).catch(() => new Map<string, { q: string; label: string }[]>()) : Promise.resolve(new Map<string, { q: string; label: string }[]>()),
  ]);
  for (const [id, refs] of deezerIds) {
    const a = artists.get(id);
    if (a?.genres.length) refs.forEach((ref) => out.set(ref, a.genres.map((g: { label: string }) => g.label)));
  }
  for (const i of items) {
    if (i.provider === "wikidata" && filmMap.get(i.providerId)) out.set(i.ref, filmMap.get(i.providerId)!);
    if (i.provider === "tvmaze" && showMap.get(i.providerId)) out.set(i.ref, showMap.get(i.providerId)!.map((x) => x.label));
  }
  return out;
}

/** Analyze many items with their verified tags. Results are also persisted when the server can write. */
export async function semanticsFor(items: ContentItem[]): Promise<Map<string, WorkSemantics>> {
  const real = items.filter((i) => !isVirtualRef(i.ref));
  const tags = await verifiedTags(real).catch(() => new Map<string, string[]>());
  const out = new Map<string, WorkSemantics>();
  for (const i of real) out.set(i.ref, analyze({ item: i, tags: tags.get(i.ref) }));
  persistSemantics(real, out, tags);
  return out;
}

export const TIER_CUTS = { "very-close": 0.58, similar: 0.4, related: 0.22 } as const;
export function semanticTier(score: number): Tier {
  if (score >= TIER_CUTS["very-close"]) return "very-close";
  if (score >= TIER_CUTS.similar) return "similar";
  if (score >= TIER_CUTS.related) return "related";
  return "unexpected";
}

const names = (dims: string[], max = 3) => {
  const t = serverT();
  return listJoin(dims.slice(0, max).map((d) => t(dimKey(d))), t.locale);
};

/** What kind of music a song is: family, verified styles, how it sounds, how it feels. */
export function keyIdeas(s: WorkSemantics) {
  return {
    families: (s.families ?? []).slice(0, 2),
    styles: (s.styles ?? []).slice(0, 4),
    sound: topDims(s, 3, ["frm"]).map((d) => d.dim),
    feel: topDims(s, 2, ["emo", "atm"]).map((d) => d.dim),
  };
}

export function semanticExplanation(seed: ContentItem, cand: ContentItem, s: SimilarityResult, aff: { hits: string[] }, candSem: WorkSemantics): string {
  const t = serverT();
  const noun = t(`engine.noun.${cand.kind}`);
  const level = confidenceLevel(s.confidence);
  const parts: string[] = [];
  const shared = s.shared.filter((d) => !d.startsWith("frm.") || s.shared.length < 3);
  if (isVirtualRef(seed.ref)) {
    parts.push(shared.length ? t("sem.explain.mood", { noun, list: names(shared), seed: seed.title }) : t("engine.explain.detourMood", { noun }));
  } else if (shared.length) {
    const otherCreator = !s.sharedCreators.length && seed.creators.length > 0 && cand.creators.length > 0;
    if (s.crossCategory) parts.push(t("sem.explain.cross", { noun, list: names(shared), seed: seed.title, category: t(`common.categories.${cand.category}`).toLowerCase() }));
    else parts.push(t(otherCreator ? "sem.explain.otherCreator" : "sem.explain.same", { list: names(shared), seed: seed.title, role: t(`engine.role.${cand.kind}`) }));
  } else {
    parts.push(t("sem.explain.weak", { noun, seed: seed.title }));
  }
  if (s.sharedFamilies?.length && cand.category === "music" && seed.category === "music") {
    parts.push(t("sem.explain.family", { family: s.sharedFamilies.slice(0, 2).map((f) => t(`sem.family.${f}.name`)).join(" · ") }));
  }
  if (s.differs.length && shared.length) parts.push(t("sem.explain.differs", { list: names(s.differs, 2) }));
  if (aff.hits.length) parts.push(t("sem.explain.profile", { list: names(aff.hits, 2) }));
  const exp = (Object.entries(candSem.exp) as [Experience, number][]).sort((a, b) => b[1] - a[1])[0];
  if (exp && exp[1] >= 0.4 && parts.length < 3) parts.push(t("sem.explain.experience", { experience: t(experienceKey(exp[0])).toLowerCase() }));
  if (level === "low") parts.push(t("sem.explain.lowConfidence"));
  return parts.join(" ");
}

export interface SemRankOptions {
  taste?: SemanticTaste | null;
  exclude?: Set<string>;
  limit?: number;
  serendipity?: number;
  /** Max recommendations per creator (default 2). Seed creators get one slot unless allowSeedCreator. */
  perCreator?: number;
  allowSeedCreator?: boolean;
}

/** Rank candidates against a seed with the semantic engine. */
export function rankWithSemantics(seed: ContentItem, seedSem: WorkSemantics, candidates: ContentItem[], sem: Map<string, WorkSemantics>, o: SemRankOptions = {}): Recommendation[] {
  const { taste, exclude, limit = 24, serendipity = 0.15, perCreator = 2 } = o;
  const seen = new Set<string>([seed.ref]);
  const seedCreators = new Set(seed.creators.map(normText));
  const scored: (Recommendation & { _creators: string[] })[] = [];
  const exploration = taste?.exploration ?? 0;

  for (const cand of candidates) {
    if (seen.has(cand.ref) || exclude?.has(cand.ref)) continue;
    seen.add(cand.ref);
    const cs = sem.get(cand.ref);
    if (!cs) continue;
    const s = compareWorks(seedSem, cs, taste?.facetWeights);
    const aff = semanticAffinity(cs.v, taste);
    // The person's taste nudges the order; it never turns a weak match into a strong one.
    let score = s.score + aff.score * 0.14;
    if (s.sharedCreators.length && !o.allowSeedCreator) score -= 0.04; // prefer other creators at equal depth
    score = Math.max(0, Math.min(1, score));
    const tier = semanticTier(score);
    const tags = topDims(cs, 4, ["emo", "atm", "sty", "thm"]).map((d) => d.dim);
    scored.push({
      item: cand,
      score: Math.round(score * 1000) / 1000,
      tier,
      reasons: [],
      explanation: semanticExplanation(seed, cand, s, aff, cs),
      sem: {
        facets: s.facets,
        shared: s.shared,
        differs: s.differs,
        tags,
        experiences: (Object.entries(cs.exp) as [string, number][]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([e]) => e),
        confidence: s.confidence,
        level: confidenceLevel(s.confidence),
        sharedCreators: s.sharedCreators.length ? cand.creators.filter((c) => s.sharedCreators.includes(normText(c))) : [],
        crossCategory: s.crossCategory,
        vector: Object.fromEntries(topDims(cs, 14).map((d) => [d.dim, d.w])),
        evidence: Object.fromEntries(s.shared.slice(0, 4).map((d) => [d, cs.ev[d] ?? []])),
        ...(cand.category === "music" ? { keyIdeas: keyIdeas(cs), sharedFamilies: s.sharedFamilies } : {}),
      },
      _creators: cand.creators.map(normText),
    });
  }
  scored.sort((a, b) => b.score - a.score || (b.sem!.confidence - a.sem!.confidence));

  // Diversity: at most `perCreator` per creator, one for the seed's own creators.
  const per = new Map<string, number>();
  const diverse = scored.filter((r) => {
    const key = r._creators[0] ?? r.item.ref;
    const cap = r._creators.some((c) => seedCreators.has(c)) && !o.allowSeedCreator ? 1 : perCreator;
    const n = per.get(key) ?? 0;
    if (n >= cap) return false;
    per.set(key, n + 1);
    return true;
  });

  const unexpectedSlots = Math.round(limit * Math.min(0.5, Math.max(0, serendipity + exploration)));
  const main = diverse.filter((r) => r.tier !== "unexpected").slice(0, limit - unexpectedSlots);
  // Unexpected picks still need at least one real shared thread.
  const surprises = diverse.filter((r) => r.tier === "unexpected" && r.sem!.shared.length > 0).slice(0, limit - main.length);
  return [...main, ...surprises].map(({ _creators, ...r }) => (void _creators, r));
}

/** Convenience: enrich + analyze + rank. */
export async function semanticRank(seed: ContentItem, candidates: ContentItem[], o: SemRankOptions & { seedSem?: WorkSemantics } = {}) {
  const sem = await semanticsFor(isVirtualRef(seed.ref) ? candidates : [seed, ...candidates]);
  const seedSem = o.seedSem ?? (isVirtualRef(seed.ref) ? virtualSemantics(seed) : sem.get(seed.ref)!);
  return { recs: rankWithSemantics(seed, seedSem, candidates, sem, o), seedSem, sem };
}
