import "server-only";
/**
 * Persistence of the shared semantic catalog in Supabase (work_semantics + pgvector).
 * Writes need the server-only secret key; without it MOOD still works (analysis is recomputed
 * and cached in memory), it just doesn't build the shared catalog.
 */
import type { ContentItem } from "@/types/content";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { ALL_DIMS } from "./vocab";
import type { WorkSemantics } from "./analyze";
import type { SimilarityResult } from "./similarity";

const written = new Map<string, number>();
const RECENT_MS = 6 * 3600_000;

/** Fixed-order embedding over ALL_DIMS (for pgvector), as the text form pgvector accepts. */
export function toEmbedding(v: Record<string, number>) {
  return `[${ALL_DIMS.map((d) => (v[d] ?? 0).toFixed(3)).join(",")}]`;
}

export function persistSemantics(items: ContentItem[], sem: Map<string, WorkSemantics>, tags: Map<string, string[]>) {
  const sb = getAdminSupabase();
  if (!sb) return;
  const now = Date.now();
  const rows = items
    .filter((i) => sem.get(i.ref) && Object.keys(sem.get(i.ref)!.v).length && now - (written.get(i.ref) ?? 0) > RECENT_MS)
    .slice(0, 80)
    .map((i) => {
      const s = sem.get(i.ref)!;
      written.set(i.ref, now);
      return {
        ref: i.ref,
        category: i.category,
        kind: i.kind,
        title: i.title.slice(0, 300),
        creators: i.creators.slice(0, 8),
        year: i.year ?? null,
        image_url: i.image?.startsWith("https://") ? i.image : null,
        // 1. verified data (as received from the providers)
        verified: { genres: i.genres.slice(0, 12), keywords: i.keywords.slice(0, 20), tags: (tags.get(i.ref) ?? []).slice(0, 20), provider: i.provider },
        // 2. semantic analysis (derived, traceable through evidence)
        vector: s.v,
        evidence: s.ev,
        experiences: s.exp,
        embedding: toEmbedding(s.v),
        confidence: s.confidence,
        analyzer: s.analyzer,
        updated_at: new Date().toISOString(),
      };
    });
  if (!rows.length) return;
  void sb.from("work_semantics").upsert(rows, { onConflict: "ref" }).then(({ error }) => {
    if (error) console.warn("[semantics] persist failed:", error.message);
  });
}

/** 3. similarity inferences, kept per analyzer version. */
export function persistRelations(seedRef: string, rels: { ref: string; s: SimilarityResult }[], analyzer: string) {
  const sb = getAdminSupabase();
  if (!sb || seedRef.startsWith("mood:") || !rels.length) return;
  const rows = rels.slice(0, 30).map(({ ref, s }) => ({
    seed_ref: seedRef,
    cand_ref: ref,
    analyzer,
    score: s.score,
    confidence: s.confidence,
    facets: s.facets,
    shared: s.shared,
    cross_category: s.crossCategory,
    updated_at: new Date().toISOString(),
  }));
  void sb.from("semantic_relations").upsert(rows, { onConflict: "seed_ref,cand_ref,analyzer" }).then(({ error }) => {
    if (error) console.warn("[semantics] relations failed:", error.message);
  });
}

/** Nearest analyzed works in the shared catalog (pgvector cosine distance). Empty without data. */
export async function nearestWorks(v: Record<string, number>, category: string | null, limit = 30, exclude: string[] = []) {
  const sb = getAdminSupabase();
  if (!sb) return [] as { ref: string; similarity: number }[];
  const { data, error } = await sb.rpc("match_semantic_works", { query: toEmbedding(v), only_category: category, match_count: limit, exclude_refs: exclude });
  if (error) return [];
  return (data ?? []) as { ref: string; similarity: number }[];
}
