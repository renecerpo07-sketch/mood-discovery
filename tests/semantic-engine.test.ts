import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { analyze, type WorkSemantics } from "@/lib/semantics/analyze";
import { compareWorks, tonalConflict } from "@/lib/semantics/similarity";
import { buildSemanticTaste, semanticAffinity } from "@/lib/semantics/taste";
import { ALL_DIMS } from "@/lib/semantics/vocab";

/**
 * Fixtures are REAL metadata captured from MOOD's providers (Deezer, Wikidata, TVmaze,
 * Open Library) by scripts/capture-semantic-fixtures.mjs — nothing typed by hand.
 */
const fx = JSON.parse(fs.readFileSync("tests/fixtures/semantic-works.json", "utf8")).works as Record<string, { item: never; tags: string[] }>;
const S: Record<string, WorkSemantics> = Object.fromEntries(Object.entries(fx).map(([k, w]) => [k, analyze({ item: w.item, tags: w.tags })]));
const score = (a: string, b: string) => compareWorks(S[a], S[b]).score;
const creators = (k: string) => (fx[k].item as unknown as { creators: string[] }).creators;
const ranking = (seed: string) =>
  Object.keys(S)
    .filter((k) => k !== seed)
    .sort((a, b) => score(seed, b) - score(seed, a));

describe("semantic analysis (verified metadata → dimensions)", () => {
  it("keeps the pgvector dimension in sync with the vocabulary", () => {
    const sql = fs.readFileSync("supabase/migrations/20261213000000_semantic_engine.sql", "utf8");
    expect(sql).toContain(`vector(${ALL_DIMS.length})`);
  });
  it("reads dream pop / sadcore as dreamy and melancholic (Lana Del Rey)", () => {
    expect(S.lana.v["atm.dreamlike"]).toBeGreaterThan(0.6);
    expect(S.lana.v["emo.melancholy"]).toBeGreaterThan(0.6);
  });
  it("reads Mulholland Drive as mysterious, psychological, dream vs reality", () => {
    for (const d of ["emo.mystery", "sty.psychological", "thm.dreams-reality"]) expect(S.mulholland.v[d]).toBeGreaterThan(0.6);
  });
  it("traces every dimension back to evidence", () => {
    for (const s of Object.values(S)) for (const d of Object.keys(s.v)) expect(s.ev[d]?.length).toBeGreaterThan(0);
  });
  it("never puts sound dimensions on films or narrative dimensions on songs", () => {
    expect(Object.keys(S.mulholland.v).some((d) => ["frm.guitar", "frm.reverb", "frm.synth"].includes(d))).toBe(false);
    expect(Object.keys(S.lana.v).some((d) => ["frm.character-driven", "frm.investigation"].includes(d))).toBe(false);
  });
  it("gives lower confidence to thin metadata", () => {
    expect(S.hangover.confidence).toBeLessThan(S.mulholland.confidence);
    expect(S.mazzy.confidence).toBeLessThan(S.lana.confidence);
  });
});

describe("similarity across DIFFERENT creators", () => {
  it("music: Lana Del Rey → dream pop by other artists ranks above dance / reggaeton", () => {
    const r = ranking("lana").filter((k) => S[k].category === "music");
    expect(r.slice(0, 3)).toEqual(expect.arrayContaining(["beachhouse", "cocteau"]));
    expect(score("lana", "beachhouse")).toBeGreaterThan(score("lana", "daftpunk") + 0.15);
    expect(score("lana", "cocteau")).toBeGreaterThan(score("lana", "badbunny") + 0.15);
  });
  it("film: Mulholland Drive → Black Swan (Aronofsky) far above The Hangover", () => {
    expect(creators("blackswan")).not.toContain("David Lynch");
    expect(score("mulholland", "blackswan")).toBeGreaterThan(0.5);
    expect(score("mulholland", "hangover")).toBeLessThan(0.25);
  });
  it("series: Twin Peaks → True Detective first, sitcoms last", () => {
    const r = ranking("twinpeaks").filter((k) => S[k].category === "series");
    expect(r[0]).toBe("truedetective");
    expect(score("twinpeaks", "friends")).toBeLessThan(0.2);
  });
  it("series: a crime comedy is penalized against a dark mystery (tonal conflict)", () => {
    expect(tonalConflict(S.twinpeaks, S.brooklyn)).toBeGreaterThan(0.4);
    expect(score("twinpeaks", "truedetective")).toBeGreaterThan(score("twinpeaks", "brooklyn"));
  });
  it("books: Norwegian Wood → The Bell Jar / The Catcher in the Rye above The Hobbit", () => {
    expect(score("norwegianwood", "belljar")).toBeGreaterThan(score("norwegianwood", "hobbit"));
    expect(score("norwegianwood", "catcher")).toBeGreaterThan(score("norwegianwood", "hobbit"));
  });
});

describe("cross-category links", () => {
  it("Lana Del Rey connects to Mulholland Drive and Norwegian Wood more than to comedies", () => {
    const r = compareWorks(S.lana, S.mulholland);
    expect(r.crossCategory).toBe(true);
    expect(r.score).toBeGreaterThan(score("lana", "hangover"));
    expect(score("lana", "norwegianwood")).toBeGreaterThan(score("lana", "friends"));
  });
  it("never inflates a pair that shares nothing deep", () => {
    const r = compareWorks(S.twinpeaks, S.cocteau);
    expect(r.depth).toBe(0);
    expect(r.score).toBeLessThanOrEqual(0.22);
  });
});

describe("learned semantic taste", () => {
  it("is weak with few signals and grows progressively", () => {
    const one = buildSemanticTaste([{ vector: S.lana.v, weight: 2 }]);
    const many = buildSemanticTaste(["lana", "cocteau", "beachhouse", "mulholland", "norwegianwood"].map((k) => ({ vector: S[k].v, weight: 2 })));
    expect(one.strength).toBeLessThan(many.strength);
    expect(many.strength).toBeLessThan(1);
  });
  it("prefers works like the liked ones and pushes away disliked ones", () => {
    const t = buildSemanticTaste([
      ...["lana", "mulholland", "belljar"].map((k) => ({ vector: S[k].v, weight: 2 })),
      { vector: S.hangover.v, weight: -1.6 },
      { vector: S.friends.v, weight: -1.6 },
    ]);
    expect(semanticAffinity(S.blackswan.v, t).score).toBeGreaterThan(semanticAffinity(S.brooklyn.v, t).score);
  });
  it("old signals fade (half-life) so the profile is not permanent", () => {
    const old = new Date(Date.now() - 400 * 86_400_000).toISOString();
    const t = buildSemanticTaste([
      { vector: S.hangover.v, weight: 2, at: old },
      { vector: S.mulholland.v, weight: 2 },
    ]);
    expect(t.pos["emo.mystery"] ?? 0).toBeGreaterThan(t.pos["emo.humor"] ?? 0);
  });
  it("'what I liked' aspects shift facet weights", () => {
    const t = buildSemanticTaste([{ vector: S.lana.v, weight: 1.5, liked: ["atmosphere"] }]);
    expect(t.facetWeights.atm).toBeGreaterThan(t.facetWeights.thm);
  });
});

describe("experiences", () => {
  it("a slow melancholic song is for remembering, not 'intense'", () => {
    expect(S.lana.exp.intense ?? 0).toBeLessThan(S.lana.exp.remember ?? 0);
  });
  it("a thriller is for tension", () => {
    expect(S.blackswan.exp.tension ?? 0).toBeGreaterThan(0.5);
  });
});

describe("music genre families (key ideas)", () => {
  it("classifies real songs by their verified genres", () => {
    expect(S.lana.families).toContain("dream-pop");
    expect(S.cocteau.families?.[0]).toBe("dream-pop");
    expect(S.portishead.families).toContain("trip-hop");
    expect(S.daftpunk.families).toContain("electronic");
    expect(S.badbunny.families).toContain("latin-urban");
  });
  it("the most specific genre wins ('dream pop' is not plain 'pop')", async () => {
    const { familyOf } = await import("@/lib/semantics/music-genres");
    expect(familyOf("dream pop")).toBe("dream-pop");
    expect(familyOf("baroque pop")).toBe("art-pop");
    expect(familyOf("pop")).toBe("pop");
    expect(familyOf("Something unknown")).toBeNull();
  });
  it("shared families raise the genre facet between different artists", () => {
    const near = compareWorks(S.lana, S.beachhouse);
    const far = compareWorks(S.lana, S.daftpunk);
    expect(near.sharedFamilies).toContain("dream-pop");
    expect(near.facets.genre ?? 0).toBeGreaterThan(far.facets.genre ?? 0);
  });
  it("films and books get no music families", () => {
    expect(S.mulholland.families).toBeUndefined();
  });
  it("every family has a name and key idea in all 5 languages", async () => {
    const { FAMILY_IDS } = await import("@/lib/semantics/music-genres");
    for (const l of ["es", "en", "zh", "ja", "ru"]) {
      const j = JSON.parse(fs.readFileSync(`src/locales/${l}/sem.json`, "utf8"));
      for (const f of FAMILY_IDS) {
        expect(j.family[f]?.name, `${l}.${f}`).toBeTruthy();
        expect(j.family[f]?.idea, `${l}.${f}`).toBeTruthy();
      }
    }
  });
});
