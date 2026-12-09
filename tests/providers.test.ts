/**
 * Integration-style tests for the provider layer: HTTP resilience, normalization of each
 * provider's payload shape, and the API route handlers — with `fetch` stubbed so they are
 * deterministic. (Live API checks are documented in docs/TESTING.md.)
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchJson, ProviderError } from "@/lib/api/http";
import { buildBooksQuery, normalizeOlDoc, normalizeVolume, splitCategories } from "@/lib/providers/books";
import { deezerCheck, normalizeAlbum, normalizeArtist, normalizeTrack, youtubeSearchUrl } from "@/lib/providers/deezer";
import { filterShows, normalizeShow, type RawShow } from "@/lib/providers/tvmaze";
import { cleanGenre, filmQuery } from "@/lib/providers/wikidata";
import { normalizeDetails, normalizeListItem } from "@/lib/providers/tmdb";
import { searchQuerySchema, browseSchema, refSchema } from "@/lib/validation/schemas";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

describe("fetchJson", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("retries on 5xx and caches successful GETs", async () => {
    const f = vi.fn().mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json({ ok: 1 }));
    vi.stubGlobal("fetch", f);
    const url = "https://example.test/retry";
    expect(await fetchJson(url, { provider: "t", retries: 2 })).toEqual({ ok: 1 });
    expect(await fetchJson(url, { provider: "t" })).toEqual({ ok: 1 }); // cached
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("maps 404 to not_found without retrying", async () => {
    const f = vi.fn().mockResolvedValue(json({}, 404));
    vi.stubGlobal("fetch", f);
    await expect(fetchJson("https://example.test/missing", { provider: "t" })).rejects.toMatchObject({ code: "not_found" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("surfaces rate limiting after exhausting retries", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({}, 429, { "retry-after": "0" })));
    const err = (await fetchJson("https://example.test/limited", { provider: "t", retries: 1 }).catch((e: unknown) => e)) as ProviderError;
    expect(err).toBeInstanceOf(ProviderError);
    expect(err.code).toBe("rate_limited");
  });
});

describe("books normalization", () => {
  it("builds field-specific Google Books queries", () => {
    expect(buildBooksQuery("Borges", "author")).toBe('inauthor:"Borges"');
    expect(buildBooksQuery("978-0-307-47472-8", "isbn")).toBe("isbn:9780307474728");
    expect(buildBooksQuery("poesía", "subject")).toBe('subject:"poesía"');
  });

  it("splits hierarchical categories", () => {
    expect(splitCategories(["Fiction / Mystery & Detective / General"])).toEqual(["Fiction", "Mystery & Detective"]);
  });

  it("normalizes a Google Books volume without inventing data", () => {
    const item = normalizeVolume({
      id: "abc_123",
      volumeInfo: {
        title: "Rayuela",
        authors: ["Julio Cortázar"],
        publishedDate: "1963-06-28",
        industryIdentifiers: [{ type: "ISBN_13", identifier: "9788437604572" }],
        imageLinks: { thumbnail: "http://books.google.com/x.jpg&edge=curl" },
        description: "<p>Una <b>novela</b></p>",
        language: "es",
      },
    });
    expect(item.ref).toBe("gbooks:book:abc_123");
    expect(item.year).toBe(1963);
    expect(item.image).toBe("https://books.google.com/x.jpg");
    expect(item.description).toBe("Una novela");
    expect(item.meta?.isbn13).toBe("9788437604572");
    expect(item.meta?.pages).toBeNull();
    expect(item.rating).toBeNull();
  });

  it("normalizes an Open Library doc", () => {
    const item = normalizeOlDoc({ key: "/works/OL1W", title: "Ficciones", author_name: ["Jorge Luis Borges"], cover_i: 42, first_publish_year: 1944 });
    expect(item.ref).toBe("openlibrary:book:OL1W");
    expect(item.image).toBe("https://covers.openlibrary.org/b/id/42-L.jpg");
  });
});

describe("deezer normalization", () => {
  const album = { id: 302127, title: "Discovery", release_date: "2001-03-07", cover_xl: "https://cdn-images.dzcdn.net/a.jpg" };
  it("normalizes tracks, albums and artists and links to Deezer", () => {
    const t = normalizeTrack({ id: 3135556, title: "Harder", duration: 224, preview: "https://cdnt-preview.dzcdn.net/x.mp3", artist: { id: 27, name: "Daft Punk" }, album }, ["Electro"]);
    expect(t).toMatchObject({ ref: "deezer:track:3135556", year: 2001, subtitle: "Daft Punk", genres: ["Electro"], externalUrl: "https://www.deezer.com/track/3135556" });
    expect(t.meta).toMatchObject({ artistId: "27", durationMs: 224000, hasPreview: 1 });
    // The signed preview URL is never stored on the item.
    expect(JSON.stringify(t)).not.toContain("cdnt-preview");
    const al = normalizeAlbum({ ...album, genres: { data: [{ id: 106, name: "Electro" }] }, nb_tracks: 14, artist: { id: 27, name: "Daft Punk" } });
    expect(al).toMatchObject({ kind: "album", genres: ["Electro"], creators: ["Daft Punk"] });
    expect(normalizeArtist({ id: 27, name: "Daft Punk" }).genres).toEqual([]); // never invented
  });
  it("turns Deezer's HTTP-200 error bodies into typed errors", () => {
    expect(() => deezerCheck({ error: { code: 800, message: "no data" } })).toThrow(ProviderError);
    try {
      deezerCheck({ error: { code: 4, message: "Quota" } });
    } catch (e) {
      expect((e as ProviderError).code).toBe("rate_limited");
    }
    expect(() => deezerCheck({ data: [] })).not.toThrow();
  });
  it("builds a YouTube search link without any key", () => {
    expect(youtubeSearchUrl({ title: "Harder", subtitle: "Daft Punk", kind: "track" })).toBe("https://www.youtube.com/results?search_query=Harder%20Daft%20Punk");
  });
});

describe("tvmaze normalization", () => {
  const show: RawShow = {
    id: 42361, url: "https://www.tvmaze.com/shows/42361/normal-people", name: "Normal People", type: "Scripted", language: "English",
    genres: ["Drama", "Romance"], status: "Ended", premiered: "2020-04-26", rating: { average: 8 }, weight: 96,
    image: { original: "http://static.tvmaze.com/x.jpg" }, summary: "<p><b>Normal People</b> tracks…</p>",
    _embedded: { crew: [{ type: "Creator", person: { name: "Sally Rooney" } }], seasons: [{ number: 1, episodeOrder: 12 }] },
  };
  it("normalizes a show with creators, Spanish genres, https images and plain text", () => {
    const s = normalizeShow(show);
    expect(s).toMatchObject({ ref: "tvmaze:tv:42361", title: "Normal People", year: 2020, language: "en", rating: 8, creators: ["Sally Rooney"], genres: ["Drama", "Romance"] });
    expect(s.image).toBe("https://static.tvmaze.com/x.jpg");
    expect(s.description).toBe("Normal People tracks…");
    expect(s.meta).toMatchObject({ seasons: 1, episodes: 12 });
  });
  it("filters by TMDB genre ids, language and year", () => {
    const other: RawShow = { ...show, id: 1, genres: ["Comedy"], language: "Spanish", premiered: "2015-01-01" };
    expect(filterShows([show, other], { genre: "10749" }).map((x) => x.id)).toEqual([42361]);
    expect(filterShows([show, other], { language: "es" }).map((x) => x.id)).toEqual([1]);
    expect(filterShows([show, other], { year: 2015 }).map((x) => x.id)).toEqual([1]);
  });
});

describe("wikidata", () => {
  it("maps TMDB genre ids and filters into a bounded SPARQL query", () => {
    const q = filmQuery({ genre: "18|10749", language: "es", year: 2003, page: 2 });
    expect(q).toContain("VALUES ?g { wd:Q130232 wd:Q1054574 }");
    expect(q).toContain("wdt:P364 wd:Q1321");
    expect(q).toContain("YEAR(?d) = 2003");
    expect(q).toContain("LIMIT 20 OFFSET 20");
    expect(filmQuery({ genre: "18,35" })).toContain("wd:Q157443.");
    expect(filmQuery({ person: "Q1; DROP" })).not.toContain("DROP");
  });
  it("cleans genre labels", () => {
    expect(cleanGenre("película de comedia")).toBe("Comedia");
    expect(cleanGenre("drama film")).toBe("Drama");
  });
});

describe("tmdb normalization", () => {
  it("maps genre ids and builds poster URLs", () => {
    const i = normalizeListItem({ id: 603, title: "The Matrix", release_date: "1999-03-31", genre_ids: [878], poster_path: "/p.jpg" }, "movie", new Map([[878, "Ciencia ficción"]]));
    expect(i).toMatchObject({ ref: "tmdb:movie:603", year: 1999, genres: ["Ciencia ficción"], image: "https://image.tmdb.org/t/p/w500/p.jpg" });
  });
  it("extracts directors, cast and keywords from details", () => {
    const i = normalizeDetails(
      {
        id: 1,
        title: "X",
        genres: [{ id: 18, name: "Drama" }],
        runtime: 125,
        credits: { cast: [{ name: "Actor", character: "Role" }], crew: [{ name: "Dir", job: "Director" }] },
        keywords: { keywords: [{ id: 1, name: "memory" }] },
      },
      "movie",
    );
    expect(i.creators).toEqual(["Dir"]);
    expect(i.cast?.[0]).toMatchObject({ name: "Actor", role: "Role" });
    expect(i.keywords).toEqual(["memory"]);
    expect(i.meta?.runtime).toBe(125);
  });
});

describe("validation", () => {
  it("validates search input", () => {
    expect(searchQuerySchema.safeParse({ q: "" }).success).toBe(false);
    expect(searchQuerySchema.parse({ q: "dune", page: "2" }).page).toBe(2);
    expect(browseSchema.safeParse({ category: "movies", genre: "18,9648" }).success).toBe(true);
    expect(browseSchema.safeParse({ category: "movies", genre: "<script>" }).success).toBe(false);
    expect(refSchema.safeParse("tmdb:movie:603").success).toBe(true);
    expect(refSchema.safeParse("tmdb:movie:603;drop").success).toBe(false);
  });
});

describe("API route handlers", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("TMDB_API_READ_TOKEN", "");
    vi.stubEnv("TMDB_API_KEY", "");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("GET /api/search returns 400 on invalid input", async () => {
    const { GET } = await import("@/app/api/search/route");
    const res = await GET(new Request("http://x/api/search?q="));
    expect(res.status).toBe(400);
  });

  it("GET /api/search uses Wikidata for movies when TMDB is not configured", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("list=search")) return json({ query: { searchinfo: { totalhits: 1 }, search: [{ title: "Q107270" }] } });
      if (url.includes("wbgetentities") && url.includes("claims"))
        return json({ entities: { Q107270: { id: "Q107270", labels: { es: { value: "Lost in Translation" } }, claims: { P136: [{ mainsnak: { datavalue: { value: { id: "Q130232" } } } }], P577: [{ mainsnak: { datavalue: { value: { time: "+2003-08-29T00:00:00Z", precision: 11 } } } }] }, sitelinks: { enwiki: { title: "Lost in Translation" } } } } });
      if (url.includes("wbgetentities")) return json({ entities: {} });
      if (url.includes("pageimages")) return json({ query: { pages: [{ title: "Lost in Translation", thumbnail: { source: "https://upload.wikimedia.org/p.jpg?x=1" } }] } });
      throw new Error("unexpected " + url);
    });
    vi.stubGlobal("fetch", fetchMock);
    const { GET } = await import("@/app/api/search/route");
    const res = await GET(new Request("http://x/api/search?q=lost%20in%20translation&category=movies"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items[0]).toMatchObject({ ref: "wikidata:movie:Q107270", title: "Lost in Translation", year: 2003, genres: ["Drama"], image: "https://upload.wikimedia.org/p.jpg" });
    expect(fetchMock.mock.calls.every(([u]) => !String(u).includes("themoviedb"))).toBe(true);
  });

  it("GET /api/search uses TVmaze for series when TMDB is not configured", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json([{ show: { id: 1, url: "https://www.tvmaze.com/shows/1", name: "Dark", genres: ["Mystery"], language: "German" } }])));
    const { GET } = await import("@/app/api/search/route");
    const res = await GET(new Request("http://x/api/search?q=dark&category=series"));
    expect((await res.json()).items[0]).toMatchObject({ ref: "tvmaze:tv:1", language: "de", genres: ["Misterio"] });
  });

  it("GET /api/preview only accepts Deezer track refs", async () => {
    const { GET } = await import("@/app/api/preview/route");
    expect((await GET(new Request("http://x/api/preview?ref=deezer:album:1"))).status).toBe(400);
    expect((await GET(new Request("http://x/api/preview?ref=https://evil"))).status).toBe(400);
  });

  it("GET /api/search falls back to Open Library when Google Books fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("googleapis.com")) return json({ error: { code: 429 } }, 429);
        return json({ numFound: 1, docs: [{ key: "/works/OL9W", title: "Pedro Páramo", author_name: ["Juan Rulfo"] }] });
      }),
    );
    const { GET } = await import("@/app/api/search/route");
    const res = await GET(new Request("http://x/api/search?q=pedro%20paramo&category=books"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items[0]).toMatchObject({ ref: "openlibrary:book:OL9W", title: "Pedro Páramo" });
  });

  it("GET /api/item rejects malformed refs", async () => {
    const { GET } = await import("@/app/api/item/route");
    const res = await GET(new Request("http://x/api/item?ref=../../secret"));
    expect(res.status).toBe(400);
  });
});
