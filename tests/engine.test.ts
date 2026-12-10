import { describe, expect, it } from "vitest";
import { compare, extractFeatures, jaccard, rank, similarity, tierFor } from "@/lib/recommendations/engine";
import { buildProfile, affinity, RATING_WEIGHT } from "@/lib/recommendations/profile";
import { themesFrom, norm } from "@/lib/recommendations/taxonomy";
import { MOODS } from "@/lib/recommendations/moods";
import { parseRef, makeRef, itemHref } from "@/types/content";
import { closeMovie, farMovie, mysteryBook, sadAlbum, seedMovie, item } from "./fixtures";

describe("taxonomy", () => {
  it("normalizes accents and case", () => {
    expect(norm("Ciencia Ficción")).toBe("ciencia ficcion");
  });
  it("maps Spanish and English genres to the same themes", () => {
    expect([...themesFrom(["Misterio"])]).toContain("mystery");
    expect([...themesFrom(["Mystery & Detective"])]).toContain("mystery");
    expect([...themesFrom(["indie folk"])]).toEqual(expect.arrayContaining(["calm", "melancholy"]));
  });
  it("does not confuse words that merely contain a music genre", () => {
    const t = [...themesFrom(["Latinamerican literature", "Population", "Rockefeller family"])];
    expect(t).not.toContain("joy");
    expect(t).not.toContain("energy");
    expect([...themesFrom(["Latin pop"])]).toContain("joy");
    expect([...themesFrom(["Melancholy"])]).toContain("melancholy");
  });
  it("defines the fifteen moods", () => {
    expect(MOODS).toHaveLength(15);
  });
});

describe("refs", () => {
  it("round-trips refs and rejects unsafe ids", () => {
    expect(parseRef(makeRef("tmdb", "movie", "603"))).toEqual({ provider: "tmdb", kind: "movie", id: "603" });
    expect(parseRef("tmdb:movie:../../etc")).toBeNull();
    expect(parseRef("evil:movie:1")).toBeNull();
    expect(itemHref({ ref: "tmdb:tv:1", category: "series" })).toBe("/series/tmdb%3Atv%3A1");
  });
});

describe("similarity", () => {
  it("jaccard behaves", () => {
    expect(jaccard(new Set([1, 2]), new Set([2, 3]))).toBeCloseTo(1 / 3);
    expect(jaccard(new Set(), new Set([1]))).toBe(0);
  });

  it("scores close items higher than far ones", () => {
    const close = similarity(seedMovie, closeMovie).score;
    const far = similarity(seedMovie, farMovie).score;
    expect(close).toBeGreaterThan(far);
    expect(tierFor(close)).toBe("very-close");
    expect(tierFor(far)).toBe("unexpected");
  });

  it("connects categories through shared themes", () => {
    const b = similarity(seedMovie, mysteryBook);
    expect(b.crossCategory).toBe(true);
    expect(b.sharedThemes).toContain("mystery");
    expect(b.score).toBeGreaterThan(similarity(seedMovie, sadAlbum).score);
  });

  it("extracts decade and language", () => {
    const f = extractFeatures(seedMovie);
    expect(f.decade).toBe(2000);
    expect(f.language).toBe("en");
  });
});

describe("rank", () => {
  it("excludes the seed, duplicates and excluded refs; explains every result", () => {
    const recs = rank(seedMovie, [seedMovie, closeMovie, closeMovie, farMovie, mysteryBook], {
      exclude: new Set([mysteryBook.ref]),
    });
    const refs = recs.map((r) => r.item.ref);
    expect(refs).not.toContain(seedMovie.ref);
    expect(refs).not.toContain(mysteryBook.ref);
    expect(new Set(refs).size).toBe(refs.length);
    expect(recs[0].item.ref).toBe(closeMovie.ref);
    for (const r of recs) expect(r.explanation.length).toBeGreaterThan(10);
    expect(recs[0].reasons.join(" ")).toMatch(/Director A/);
  });

  it("drops unexpected items that share nothing at all", () => {
    const stranger = item({ ref: "tmdb:movie:99", title: "Stranger", genres: [], year: null });
    const recs = rank(seedMovie, [stranger]);
    expect(recs).toHaveLength(0);
  });
});

describe("profile", () => {
  it("builds weighted preferences and computes affinity", () => {
    const p = buildProfile([
      { item: closeMovie, weight: RATING_WEIGHT.love },
      { item: farMovie, weight: RATING_WEIGHT.dislike },
    ]);
    expect(p.themes.mystery).toBeGreaterThan(0);
    expect(p.genres["comedia"]).toBeLessThan(0);
    expect(affinity(seedMovie, p).score).toBeGreaterThan(affinity(farMovie, p).score);
  });

  it("ratings change ranking order", () => {
    const neutral = rank(seedMovie, [mysteryBook, sadAlbum], { serendipity: 0.5 });
    const p = buildProfile([{ item: sadAlbum, weight: RATING_WEIGHT.love }]);
    const biased = rank(seedMovie, [mysteryBook, sadAlbum], { profile: p, serendipity: 0.5 });
    const scoreOf = (rs: typeof neutral, ref: string) => rs.find((r) => r.item.ref === ref)?.score ?? 0;
    expect(scoreOf(biased, sadAlbum.ref)).toBeGreaterThanOrEqual(scoreOf(neutral, sadAlbum.ref));
  });
});

describe("compare (Mood Match)", () => {
  it("is symmetric and lists shared and distinct traits", () => {
    const ab = compare(seedMovie, closeMovie);
    const ba = compare(closeMovie, seedMovie);
    expect(ab.score).toBeCloseTo(ba.score, 5);
    expect(ab.sharedThemes).toContain("misterio");
    expect(compare(seedMovie, farMovie).score).toBeLessThan(ab.score);
  });

  it("picks the item closer to the user's profile", () => {
    const p = buildProfile([{ item: farMovie, weight: RATING_WEIGHT.love }]);
    expect(compare(seedMovie, farMovie, p).preferred).toBe("b");
  });
});
