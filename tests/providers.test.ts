/**
 * Integration-style tests for the provider layer: HTTP resilience, normalization of each
 * provider's payload shape, and the API route handlers — with `fetch` stubbed so they are
 * deterministic. (Live API checks are documented in docs/TESTING.md.)
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchJson, ProviderError } from "@/lib/api/http";
import { buildBooksQuery, normalizeOlDoc, normalizeVolume, splitCategories } from "@/lib/providers/books";
import { normalizeAlbum, normalizeArtist, normalizeTrack } from "@/lib/providers/spotify";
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

describe("spotify normalization", () => {
  const album = { id: "al1", name: "Album", release_date: "1997-05-21", images: [{ url: "https://i.scdn.co/a" }], artists: [{ id: "ar1", name: "Band" }] };
  it("normalizes tracks, albums and artists and links to Spotify", () => {
    const t = normalizeTrack({ id: "tr1", name: "Song", artists: [{ id: "ar1", name: "Band" }], album, duration_ms: 1000 });
    expect(t).toMatchObject({ ref: "spotify:track:tr1", year: 1997, subtitle: "Band", externalUrl: "https://open.spotify.com/track/tr1" });
    expect(t.meta?.artistId).toBe("ar1");
    expect(normalizeAlbum(album).kind).toBe("album");
    expect(normalizeArtist({ id: "ar1", name: "Band" }).genres).toEqual([]); // genres may be absent; never invented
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

  it("GET /api/search reports an unconfigured provider with 503", async () => {
    const { GET } = await import("@/app/api/search/route");
    const res = await GET(new Request("http://x/api/search?q=dune&category=movies"));
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("not_configured");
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
