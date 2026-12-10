import "server-only";
import * as tmdb from "@/lib/providers/tmdb";
import * as screen from "@/lib/providers/screen";
import * as tvmaze from "@/lib/providers/tvmaze";
import * as wikidata from "@/lib/providers/wikidata";
import * as deezer from "@/lib/providers/deezer";
import * as books from "@/lib/providers/books";
import { memo, ProviderError } from "@/lib/api/http";
import { requestLocale, serverT } from "@/lib/i18n-request";
import { dominantThemes } from "@/lib/recommendations/engine";
import { keyIdeas, semanticRank, semanticsFor, virtualSemantics, isVirtualRef } from "@/lib/semantics/engine";
import { bookSubjectsForVector, musicStylesForVector, themesForVector } from "@/lib/semantics/queries";
import type { WorkSemantics } from "@/lib/semantics/analyze";
import { THEME_TO_BOOK_SUBJECT, THEME_TO_MUSIC, THEME_TO_TMDB_MOVIE, THEME_TO_TMDB_TV, type Theme } from "@/lib/recommendations/taxonomy";
import { MOOD_BY_ID, MOODS, type MoodId } from "@/lib/recommendations/moods";
import { topThemes, type TasteProfile } from "@/lib/recommendations/profile";
import { parseRef, type Category, type ContentItem, type Page, type Recommendation } from "@/types/content";

/** Run a provider call; convert failures into an empty result + error label (partial results > total failure). */
export async function safe<T>(fn: () => Promise<T>, fallback: T, errors?: string[]): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (errors) errors.push(err instanceof ProviderError ? `${err.provider}: ${err.message}` : "Error inesperado");
    return fallback;
  }
}

const emptyPage: Page<ContentItem> = { items: [], page: 1, totalPages: 0, totalResults: 0, hasMore: false };

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

export interface SearchOptions {
  page?: number;
  /** music: track|artist|album — books: all|title|author|isbn|subject|publisher — movies/series: title|person */
  field?: string;
  year?: number;
  language?: string;
  genre?: string;
}

export async function searchCategory(category: Category, q: string, o: SearchOptions = {}): Promise<Page<ContentItem>> {
  const page = o.page ?? 1;
  switch (category) {
    case "music": {
      // Deezer search has no year/genre filters: those apply when browsing charts.
      const type = (["track", "artist", "album"].includes(o.field ?? "") ? o.field : "track") as deezer.DeezerType;
      return deezer.search(q, type, page);
    }
    case "movies":
    case "series": {
      const media = category === "movies" ? "movie" : "tv";
      if (o.field === "person") {
        const works = await screen.personWorks(media, q);
        return { items: works, page: 1, totalPages: 1, totalResults: works.length, hasMore: false };
      }
      return screen.search(media, q, page, { year: o.year });
    }
    case "books":
      return books.searchBooks(q, { field: (o.field as books.BookField) ?? "all", language: o.language, page });
  }
}

/** Universal search: top results from all four catalogs in parallel. */
export async function searchAll(q: string) {
  const errors: string[] = [];
  const [music, movies, series, bookRes] = await Promise.all([
    safe(() => deezer.search(q, "track", 1), emptyPage, errors),
    safe(() => screen.search("movie", q, 1), emptyPage, errors),
    safe(() => screen.search("tv", q, 1), emptyPage, errors),
    safe(() => books.searchBooks(q, { page: 1 }), emptyPage, errors),
  ]);
  return {
    music: music.items.slice(0, 10),
    movies: movies.items.slice(0, 10),
    series: series.items.slice(0, 10),
    books: bookRes.items.slice(0, 10),
    errors,
  };
}

/* ------------------------------------------------------------------ */
/* Browse (finders without a query)                                    */
/* ------------------------------------------------------------------ */

export interface BrowseOptions {
  list?: "popular" | "top_rated" | "trending" | "discover" | "new";
  genre?: string;
  year?: number;
  sort?: tmdb.DiscoverFilters["sort"];
  language?: string;
  page?: number;
  subject?: string;
  /** music: track|album|artist chart */
  field?: string;
}

export async function browse(category: Category, o: BrowseOptions = {}): Promise<Page<ContentItem>> {
  const page = o.page ?? 1;
  if (category === "movies" || category === "series") {
    const media = category === "movies" ? "movie" : "tv";
    const list = o.list === "popular" || o.list === "top_rated" || o.list === "trending" ? o.list : undefined;
    if (o.genre || o.year || o.language || o.list === "discover" || o.sort) {
      return screen.discover(media, { genre: o.genre, year: o.year, sort: o.sort, language: o.language, page, list });
    }
    return screen.list(media, list ?? "popular", page);
  }
  if (category === "music") {
    // Deezer charts: global (genre 0) or per genre.
    const type = (["track", "artist", "album"].includes(o.field ?? "") ? o.field : "track") as deezer.DeezerType;
    const genreId = Number(o.genre) || 0;
    return deezer.chart(genreId, type, page);
  }
  return books.searchBooks(o.subject || "fiction", { field: "subject", language: o.language, page, orderBy: o.list === "new" ? "newest" : "relevance" });
}

export async function genres(category: "music" | "movies" | "series") {
  if (category === "music") return deezer.getGenres();
  return screen.genres(category === "movies" ? "movie" : "tv");
}

/* ------------------------------------------------------------------ */
/* Detail                                                              */
/* ------------------------------------------------------------------ */

export interface ItemDetail {
  item: ContentItem;
  /** Provider-native related lists (TMDB recommendations/similar, album tracks…). */
  related: ContentItem[];
  tracks?: { id: string; name: string; durationMs: number; number: number }[];
  albums?: ContentItem[];
}

export async function getItem(ref: string): Promise<ItemDetail> {
  const p = parseRef(ref);
  if (!p) throw new ProviderError("Referencia no válida", "mood", 400, "not_found");
  switch (p.provider) {
    case "tmdb": {
      const media = p.kind === "tv" ? "tv" : "movie";
      const d = await tmdb.details(media, p.id);
      return { item: d.item, related: [...d.recommendations, ...d.similar] };
    }
    case "tvmaze":
      return { item: await tvmaze.details(p.id), related: [] };
    case "wikidata": {
      const d = await wikidata.details(p.id);
      if (!d) throw new ProviderError("No encontrado", "wikidata", 404, "not_found");
      return { item: d.item, related: d.related };
    }
    case "deezer": {
      if (p.kind === "artist") {
        const [{ item, albums }, related] = await Promise.all([deezer.getArtist(p.id), safe(() => deezer.relatedArtists(p.id), [])]);
        return { item, related: related.map((a) => ({ ...a, genres: a.genres.length ? a.genres : item.genres })), albums };
      }
      if (p.kind === "album") {
        const { item, tracks } = await deezer.getAlbum(p.id);
        return { item, related: [], tracks };
      }
      return { item: await deezer.getTrack(p.id), related: [] };
    }
    case "gbooks":
      return { item: await books.getVolume(p.id), related: [] };
    case "openlibrary":
      return { item: await books.getOpenLibraryWork(p.id), related: [] };
  }
}

/* ------------------------------------------------------------------ */
/* Candidate generation                                                */
/* ------------------------------------------------------------------ */

/** Music styles for a set of themes (used to find Deezer playlists). */
const stylesFor = (themes: Theme[], max = 3) => [...new Set(themes.flatMap((t) => THEME_TO_MUSIC[t] ?? []))].slice(0, max);

async function musicByThemes(themes: Theme[], type: "track" | "artist" = "track", errors?: string[]) {
  const pages = await Promise.all(
    stylesFor(themes).map((g) => safe(() => (type === "artist" ? deezer.artistsForStyle(g) : deezer.tracksForStyle(g)), [], errors)),
  );
  return pages.flat();
}

async function screenByThemes(media: tmdb.TmdbMedia, themes: Theme[], extra: Partial<tmdb.DiscoverFilters> = {}, errors?: string[]) {
  const map = media === "movie" ? THEME_TO_TMDB_MOVIE : THEME_TO_TMDB_TV;
  const ids = [...new Set(themes.flatMap((t) => map[t] ?? []))];
  if (!ids.length) return [];
  // The AND query only adds value with TMDB's large catalog; open sources get one query.
  const both = ids.length > 1 && screen.usingTmdb();
  const [orRes, andRes] = await Promise.all([
    safe(() => screen.discover(media, { genre: ids.slice(0, 4).join("|"), minVotes: 150, ...extra }), emptyPage, errors),
    both ? safe(() => screen.discover(media, { genre: ids.slice(0, 2).join(","), minVotes: 80, ...extra }), emptyPage, errors) : emptyPage,
  ]);
  return [...andRes.items, ...orRes.items];
}

async function booksByThemes(themes: Theme[], language?: string, errors?: string[]) {
  const subjects = [...new Set(themes.map((t) => THEME_TO_BOOK_SUBJECT[t]).filter(Boolean))].slice(0, 2) as string[];
  const pages = await Promise.all(subjects.map((s) => safe(() => books.searchBooks(s, { field: "subject", language }), emptyPage, errors)));
  // Subject-filtered results get the subject as a genre when Google returns none.
  return pages.flatMap((p, i) => p.items.map((b) => (b.genres.length ? b : { ...b, genres: [subjects[i]] })));
}

/** Enrich the best TMDB candidates with keywords + creators (details call, cached 6h). Open sources already carry them. */
async function enrichScreen(items: ContentItem[], max = 8) {
  const head = items.slice(0, max);
  const enriched = await Promise.all(head.map((i) => safe(() => screen.enrich(i), i)));
  return [...enriched, ...items.slice(max)];
}

async function sameCategoryCandidates(detail: ItemDetail, errors: string[]): Promise<ContentItem[]> {
  const { item } = detail;
  const themes = dominantThemes(item);
  if (item.category === "movies" || item.category === "series") {
    const media = item.kind === "tv" ? "tv" : "movie";
    const byThemes = await screenByThemes(media, themes, {}, errors);
    // provider recs first, then theme-based discovery, enrich the head for keyword/creator matching
    return enrichScreen([...detail.related, ...byThemes], 10);
  }
  if (item.category === "books") {
    const author = item.creators[0];
    const [byAuthor, bySubject, byThemes] = await Promise.all([
      author ? safe(() => books.searchBooks(author, { field: "author" }), emptyPage, errors) : emptyPage,
      item.genres[0] ? safe(() => books.searchBooks(item.genres[0], { field: "subject" }), emptyPage, errors) : emptyPage,
      booksByThemes(themes, undefined, errors),
    ]);
    return [...byAuthor.items, ...bySubject.items, ...byThemes];
  }
  // music (Deezer)
  const artistId = item.meta?.artistId as string | undefined;
  const styles = [...new Set([...item.genres.slice(0, 2), ...stylesFor(themes, 2)])];
  if (item.kind === "artist") {
    const fromStyles = await Promise.all(styles.map((g) => safe(() => deezer.artistsForStyle(g), [], errors)));
    // Deezer's related artists first: they are the strongest signal.
    return [...detail.related, ...fromStyles.flat()];
  }
  const [top, albums, fromStyles] = await Promise.all([
    artistId && item.kind === "track" ? safe(async () => (await deezer.artistTop(artistId)).map((t) => ({ ...t, genres: item.genres })), [], errors) : Promise.resolve([] as ContentItem[]),
    artistId && item.kind === "album" ? safe(() => deezer.artistAlbums(artistId), [], errors) : Promise.resolve([] as ContentItem[]),
    Promise.all(styles.map((g) => safe(() => deezer.tracksForStyle(g), [], errors))),
  ]);
  return [...top, ...albums, ...fromStyles.flat()];
}

/* ------------------------------------------------------------------ */
/* Recommendations                                                     */
/* ------------------------------------------------------------------ */

export interface RecOptions {
  profile?: TasteProfile | null;
  exclude?: string[];
  limit?: number;
}

interface RankOpts {
  profile?: TasteProfile | null;
  exclude?: Set<string>;
  limit?: number;
  serendipity?: number;
  seedSem?: WorkSemantics;
}

/** Semantic ranking for every recommendation surface (see lib/semantics). */
async function rank(seed: ContentItem, items: ContentItem[], o: RankOpts = {}): Promise<Recommendation[]> {
  const taste = o.profile?.sem ?? null;
  const seedSem = o.seedSem ?? (isVirtualRef(seed.ref) && taste && taste.signals ? virtualSemantics(seed, seed.ref === "mood:profile" ? taste.pos : undefined) : undefined);
  const { recs } = await semanticRank(seed, items, { taste, exclude: o.exclude, limit: o.limit, serendipity: o.serendipity, seedSem });
  return recs;
}

/**
 * Candidates by OTHER creators that share verified traits with the seed (Wikidata):
 * artists sharing specific genres, films sharing genres / main subjects / movements,
 * series sharing them; books by the subjects the seed's semantics point to.
 */
async function crossCreatorCandidates(item: ContentItem, seedSem: WorkSemantics | undefined, errors: string[]): Promise<ContentItem[]> {
  if (item.provider === "deezer") {
    const artistId = item.kind === "artist" ? item.providerId : (item.meta?.artistId as string | undefined);
    if (!artistId) return [];
    const tags = await safe(() => wikidata.artistGenresByDeezerIds([artistId]), new Map(), errors);
    const genres = tags.get(artistId)?.genres ?? [];
    if (!genres.length) return [];
    const artists = (await safe(() => wikidata.artistsSharingGenres(genres, [artistId]), [], errors)).slice(0, 12);
    if (item.kind === "artist") {
      const found = await Promise.all(artists.map((a) => safe(async () => (await deezer.getArtist(a.deezerId)).item, null as ContentItem | null)));
      return found.filter((x): x is ContentItem => Boolean(x));
    }
    const tops = await Promise.all(artists.map((a) => safe(() => deezer.artistTop(a.deezerId, 2), [] as ContentItem[])));
    return tops.flat();
  }
  if (item.provider === "wikidata" && item.kind === "movie") return safe(() => wikidata.filmsSharingTraits(item.providerId, 30), [], errors);
  if (item.provider === "tvmaze") {
    const tags = await safe(() => wikidata.seriesTagsByTvmazeIds([item.providerId]), new Map(), errors);
    const ids = (await safe(() => wikidata.seriesSharingTraits(tags.get(item.providerId) ?? [], [item.providerId]), [], errors)).slice(0, 16);
    const shows = await Promise.all(ids.map((id) => safe(() => tvmaze.details(id), null as ContentItem | null)));
    return shows.filter((x): x is ContentItem => Boolean(x));
  }
  if (item.category === "books" && seedSem) {
    const subjects = bookSubjectsForVector(seedSem.v, 3);
    const pages = await Promise.all(subjects.map((sub) => safe(() => books.searchBooks(sub, { field: "subject" }), emptyPage, errors)));
    return pages.flatMap((pg, i) => pg.items.map((b) => (b.genres.length ? b : { ...b, genres: [subjects[i]] })));
  }
  return [];
}

export async function similarTo(ref: string, o: RecOptions = {}) {
  const errors: string[] = [];
  const detail = await getItem(ref);
  const seedSem = (await semanticsFor([detail.item])).get(detail.item.ref);
  const candidates = await memo(`cands2:${ref}:${requestLocale()}`, 1800, async () => {
    const [same, cross] = await Promise.all([sameCategoryCandidates(detail, errors), crossCreatorCandidates(detail.item, seedSem, errors)]);
    // Other creators first: the same artist / director / author is only a complementary signal.
    return [...cross, ...same];
  });
  const recs = await rank(detail.item, candidates, { profile: o.profile, exclude: new Set(o.exclude), limit: o.limit ?? 20, serendipity: 0.15, seedSem });
  return { seed: detail.item, seedSemantics: seedSem ? publicSemantics(seedSem) : null, recommendations: recs, errors };
}

/** What the client may see of a work's analysis (dimensions with evidence, experiences, confidence). */
export function publicSemantics(s: WorkSemantics) {
  const dims = Object.entries(s.v).sort((a, b) => b[1] - a[1]).slice(0, 16);
  return {
    v: Object.fromEntries(dims),
    ev: Object.fromEntries(dims.map(([d]) => [d, s.ev[d] ?? []])),
    exp: s.exp,
    confidence: s.confidence,
    analyzer: s.analyzer,
    ...(s.category === "music" ? { keyIdeas: keyIdeas(s) } : {}),
  };
}

export async function crossDiscovery(ref: string, o: RecOptions = {}) {
  const errors: string[] = [];
  const { item } = await getItem(ref);
  const seedSem = (await semanticsFor([item])).get(item.ref);
  // Where to look comes from what the work transmits (its semantic vector), not from its creators.
  let themes = (seedSem ? themesForVector(seedSem.v, 5) : []) as Theme[];
  if (!themes.length) themes = dominantThemes(item, 5);
  if (!themes.length && o.profile) themes = topThemes(o.profile, 4);
  const styles = seedSem ? musicStylesForVector(seedSem.v, 4) : [];
  const subjects = seedSem ? bookSubjectsForVector(seedSem.v, 2) : [];
  const exclude = new Set(o.exclude);
  const lang = item.language?.slice(0, 2);

  const [music, movies, series, bookItems] = await Promise.all([
    item.category === "music" ? [] : styles.length ? Promise.all(styles.map((g) => safe(() => deezer.tracksForStyle(g, 15), [], errors))).then((x) => x.flat()) : musicByThemes(themes, "track", errors),
    item.category === "movies" ? [] : screenByThemes("movie", themes, {}, errors).then((x) => enrichScreen(x, 6)),
    item.category === "series" ? [] : screenByThemes("tv", themes, {}, errors).then((x) => enrichScreen(x, 6)),
    item.category === "books"
      ? []
      : subjects.length
        ? Promise.all(subjects.map((sub) => safe(() => books.searchBooks(sub, { field: "subject", language: lang === "es" ? "es" : undefined }), emptyPage, errors))).then((x) => x.flatMap((pg, i) => pg.items.map((b) => (b.genres.length ? b : { ...b, genres: [subjects[i]] }))))
        : booksByThemes(themes, lang === "es" ? "es" : undefined, errors),
  ]);
  const artists = item.category === "music" ? [] : styles.length ? (await Promise.all(styles.slice(0, 2).map((g) => safe(() => deezer.artistsForStyle(g, 15), [], errors)))).flat() : await musicByThemes(themes, "artist", errors);

  const r = (c: ContentItem[], limit = 8) => rank(item, c, { profile: o.profile, exclude, limit, serendipity: 0.25, seedSem });
  const [rm, ra, rmo, rs, rb] = await Promise.all([r(music), r(artists, 6), r(movies), r(series), r(bookItems)]);
  return { seed: item, themes, music: rm, artists: ra, movies: rmo, series: rs, books: rb, errors };
}

/** A pseudo-seed that represents a mood, so the engine can explain mood matches. */
function moodSeed(moodId: MoodId): ContentItem {
  const m = MOOD_BY_ID[moodId];
  return {
    ref: `mood:${moodId}`,
    provider: "tmdb",
    kind: "movie",
    category: "movies",
    providerId: moodId,
    title: serverT()("catalog.seed.mood", { mood: serverT()(`moods.${m.id}.name`) }),
    genres: [],
    keywords: m.themes,
    creators: [],
  };
}

export async function moodFeed(moodId: MoodId, o: RecOptions & { page?: number } = {}) {
  const m = MOOD_BY_ID[moodId];
  const errors: string[] = [];
  const page = o.page ?? 1;
  const [movies, series, music, bookItems] = await Promise.all([
    safe(() => screen.discover("movie", { genre: m.movieGenres, minVotes: 200, page }), emptyPage, errors),
    safe(() => screen.discover("tv", { genre: m.tvGenres, minVotes: 100, page }), emptyPage, errors),
    Promise.all(m.music.map((g) => safe(() => deezer.tracksForStyle(g, 20, page), [], errors))).then((x) => x.flat()),
    Promise.all(m.bookSubjects.map((s) => safe(() => books.searchBooks(s, { field: "subject", page }), emptyPage, errors))).then((x) =>
      x.flatMap((p, i) => p.items.map((b) => (b.genres.length ? b : { ...b, genres: [m.bookSubjects[i]] }))),
    ),
  ]);
  const seed = moodSeed(moodId);
  const exclude = new Set(o.exclude);
  const r = (items: ContentItem[]) => rank(seed, items, { profile: o.profile, exclude, limit: 12, serendipity: 0 });
  const [rm, rs, rmu, rb] = await Promise.all([r(movies.items), r(series.items), r(music), r(bookItems)]);
  return { mood: m, movies: rm, series: rs, music: rmu, books: rb, errors };
}

/** Several moods at once (max 3): each feed is fetched, then everything is re-ranked against the blend. */
export async function moodBlend(ids: MoodId[], o: RecOptions & { page?: number } = {}) {
  const unique = [...new Set(ids)].slice(0, 3);
  if (unique.length === 1) return { ...(await moodFeed(unique[0], o)), moods: [MOOD_BY_ID[unique[0]]] };
  const feeds = await Promise.all(unique.map((id) => moodFeed(id, o)));
  const t = serverT();
  const seed: ContentItem = {
    ...moodSeed(unique[0]),
    ref: "mood:blend",
    title: t("catalog.seed.combo", { combo: unique.map((id) => t(`moods.${id}.name`)).join(" + ") }),
    keywords: [...new Set(unique.flatMap((id) => MOOD_BY_ID[id].themes))],
  };
  const exclude = new Set(o.exclude);
  const pool = (k: "movies" | "series" | "music" | "books") => {
    const seen = new Set<string>();
    return feeds.flatMap((f) => f[k].map((r) => r.item)).filter((i) => (seen.has(i.ref) ? false : (seen.add(i.ref), true)));
  };
  const r = (k: "movies" | "series" | "music" | "books") => rank(seed, pool(k), { profile: o.profile, exclude, limit: 12, serendipity: 0 });
  const [rm, rs, rmu, rb] = await Promise.all([r("movies"), r("series"), r("music"), r("books")]);
  return { mood: MOOD_BY_ID[unique[0]], moods: unique.map((id) => MOOD_BY_ID[id]), movies: rm, series: rs, music: rmu, books: rb, errors: [...new Set(feeds.flatMap((f) => f.errors))] };
}

/* ------------------------------------------------------------------ */
/* Surprise Me                                                         */
/* ------------------------------------------------------------------ */

const ALL_THEMES: Theme[] = ["mystery", "romance", "adventure", "fantasy", "scifi", "history", "melancholy", "nostalgia", "calm", "joy", "inspiration", "dreamy", "coming-of-age", "travel", "philosophy"];

/**
 * Picks one adjacent theme the user has NOT explored much, combines it with a favorite theme,
 * and returns one item per category, never repeating saved or dismissed content.
 */
export async function surprise(o: RecOptions & { seed?: number; serendipity?: number; category?: Category } = {}) {
  const errors: string[] = [];
  const rnd = mulberry32(o.seed ?? Date.now());
  const fav = o.profile ? topThemes(o.profile, 3) : [];
  const unexplored = ALL_THEMES.filter((t) => !fav.includes(t) && (o.profile?.themes[t] ?? 0) >= 0);
  const wildcard = unexplored[Math.floor(rnd() * unexplored.length)] ?? "adventure";
  const anchor = fav.length ? fav[Math.floor(rnd() * fav.length)] : ALL_THEMES[Math.floor(rnd() * ALL_THEMES.length)];
  const themes: Theme[] = [anchor, wildcard];
  const page = 1 + Math.floor(rnd() * 3);
  const exclude = new Set(o.exclude);

  const want = (c: Category) => !o.category || o.category === c;
  const none = Promise.resolve([] as ContentItem[]);
  const [movies, series, music, bookItems] = await Promise.all([
    want("movies") ? screenByThemes("movie", [wildcard], { page, sort: "vote_average.desc", minVotes: 300 }, errors) : none,
    want("series") ? screenByThemes("tv", [wildcard], { page, sort: "vote_average.desc", minVotes: 150 }, errors) : none,
    want("music") ? musicByThemes(themes, "track", errors) : none,
    want("books") ? booksByThemes(themes, undefined, errors) : none,
  ]);
  const seed: ContentItem = { ref: "mood:surprise", provider: "tmdb", kind: "movie", category: "movies", providerId: "surprise", title: serverT()("catalog.seed.taste"), genres: [], keywords: themes, creators: [] };
  const pick = async (items: ContentItem[]) => {
    const pool = await rank(seed, shuffle(items, rnd), { profile: o.profile, exclude, limit: 6, serendipity: Math.max(0.2, (o.serendipity ?? 0.15) * 2) });
    return pool[Math.floor(rnd() * Math.min(pool.length, 3))] ?? null;
  };
  if (o.category) {
    // One category: deal four different cards from it.
    const items = { movies, series, music, books: bookItems }[o.category];
    const pool = await rank(seed, shuffle(items, rnd), { profile: o.profile, exclude, limit: 12, serendipity: Math.max(0.2, (o.serendipity ?? 0.15) * 2) });
    return { themes, picks: shuffle(pool, rnd).slice(0, 4), errors };
  }
  return {
    themes,
    picks: (await Promise.all([pick(movies), pick(series), pick(music), pick(bookItems)])).filter(Boolean) as Recommendation[],
    errors,
  };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rnd: () => number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Personal feed (dashboard "Para ti")                                 */
/* ------------------------------------------------------------------ */

export async function forYou(profile: TasteProfile | null, exclude: string[] = [], serendipity = 0.15) {
  const errors: string[] = [];
  // Learned semantic taste first (what the saved works transmit), then declared themes.
  const semThemes = profile?.sem?.signals ? (themesForVector(profile.sem.pos, 3) as Theme[]) : [];
  const themes = semThemes.length ? semThemes : profile ? topThemes(profile, 3) : [];
  if (!themes.length) {
    const [movies, series] = await Promise.all([
      safe(() => screen.list("movie", "trending"), emptyPage, errors),
      safe(() => screen.list("tv", "trending"), emptyPage, errors),
    ]);
    return { themes, items: [...movies.items.slice(0, 6), ...series.items.slice(0, 6)], recommendations: [] as Recommendation[], errors };
  }
  const [movies, series, music, bookItems] = await Promise.all([
    screenByThemes("movie", themes, {}, errors),
    screenByThemes("tv", themes, {}, errors),
    musicByThemes(themes, "track", errors),
    booksByThemes(themes, undefined, errors),
  ]);
  const seed: ContentItem = { ref: "mood:profile", provider: "tmdb", kind: "movie", category: "movies", providerId: "profile", title: serverT()("catalog.seed.favorites"), genres: [], keywords: themes, creators: [] };
  const ex = new Set(exclude);
  const r = (c: ContentItem[]) => rank(seed, c, { profile, exclude: ex, limit: 6, serendipity });
  const recs = interleave(await Promise.all([r(movies), r(series), r(music), r(bookItems)]));
  return { themes, items: [] as ContentItem[], recommendations: recs, errors };
}

function interleave<T>(lists: T[][]) {
  const out: T[] = [];
  const max = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

/* Featured content for the public landing page (real catalog data, never placeholders). */
/** Resolve within `ms` or give the fallback; the work keeps running and still fills the cache. */
function within<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([p, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))]);
}

export async function featured() {
  const errors: string[] = [];
  // The landing never waits long on a cold open-data query (the hero has a typographic fallback).
  const [movies, series, bookRes, music] = await Promise.all([
    within(safe(() => screen.list("movie", "trending"), emptyPage, errors), 6000, emptyPage),
    within(safe(() => screen.list("tv", "top_rated"), emptyPage, errors), 6000, emptyPage),
    within(safe(() => books.searchBooks("literary fiction", { field: "subject", language: "es", orderBy: "newest" }), emptyPage, errors), 6000, emptyPage),
    within(safe(() => deezer.chart(0, "album", 1), emptyPage, errors), 6000, emptyPage),
  ]);
  return { movies: movies.items.filter((m) => m.image), series: series.items.filter((m) => m.image), books: bookRes.items.filter((b) => b.image), music: music.items, errors };
}

/* ------------------------------------------------------------------ */
/* Daily Mood: one song, one movie, one series and one book per day    */
/* ------------------------------------------------------------------ */

function dayNumber(dateKey: string) {
  return Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000);
}

/**
 * The day's mood rotates through the ten moods (or uses the one the user asks for).
 * Picks are deterministic for a given date + mood, ranked against the user's taste
 * profile when there is one, and never repeat saved or dismissed content.
 */
export async function daily(dateKey: string, o: RecOptions & { mood?: MoodId } = {}) {
  const day = dayNumber(dateKey);
  const moodId = o.mood ?? MOODS[((day % MOODS.length) + MOODS.length) % MOODS.length].id;
  const feed = await moodFeed(moodId, { ...o, page: 1 + (day % 2) });
  const rnd = mulberry32(day * 31 + moodId.length);
  const pick = (recs: Recommendation[]) => (recs.length ? recs[Math.floor(rnd() * Math.min(recs.length, 4))] : null);
  return {
    date: dateKey,
    mood: feed.mood,
    picks: { music: pick(feed.music), movies: pick(feed.movies), series: pick(feed.series), books: pick(feed.books) },
    errors: feed.errors,
  };
}

/* ------------------------------------------------------------------ */
/* Discovery Radar                                                     */
/* ------------------------------------------------------------------ */

export type RadarSection = "trending" | "gems" | "new" | "editorial";

/** Editorial selections: hand-written collections (texts in the "radar.editorial" dictionary), each powered by a mood's live feed. */
export const EDITORIAL = [
  { id: "neon-nights", mood: "mysterious" as MoodId },
  { id: "slow-sunday", mood: "relaxed" as MoodId },
  { id: "no-map", mood: "adventurous" as MoodId },
];

export async function radar(section: RadarSection, o: RecOptions = {}) {
  const errors: string[] = [];
  const exclude = new Set(o.exclude);
  const keep = (items: ContentItem[]) => items.filter((i) => i.image && !exclude.has(i.ref));
  switch (section) {
    case "trending": {
      const [movies, series, albums, tracks] = await Promise.all([
        safe(() => screen.list("movie", "trending"), emptyPage, errors),
        safe(() => screen.list("tv", "trending"), emptyPage, errors),
        safe(() => deezer.chart(0, "album", 1), emptyPage, errors),
        safe(() => deezer.chart(0, "track", 1), emptyPage, errors),
      ]);
      return { section, items: interleave([keep(movies.items), keep(albums.items), keep(series.items), keep(tracks.items)]).slice(0, 24), errors };
    }
    case "gems": {
      // Well rated but outside the top of the charts: deeper pages of "top rated" + less-played style playlists.
      const [movies, series, music, bookRes] = await Promise.all([
        safe(() => screen.list("movie", "top_rated", 3), emptyPage, errors),
        safe(() => screen.list("tv", "top_rated", 2), emptyPage, errors),
        safe(() => deezer.tracksForStyle("indie folk", 20, 2), [], errors),
        safe(() => books.searchBooks("literary fiction", { field: "subject", page: 3 }), emptyPage, errors),
      ]);
      return { section, items: interleave([keep(movies.items), keep(music), keep(series.items), keep(bookRes.items)]).slice(0, 24), errors };
    }
    case "new": {
      const year = new Date().getFullYear();
      const [movies, series, tracks, bookRes] = await Promise.all([
        safe(() => screen.discover("movie", { year, sort: "primary_release_date.desc", minVotes: 20 }), emptyPage, errors),
        safe(() => screen.list("tv", "trending", 2), emptyPage, errors),
        safe(() => deezer.chart(0, "track", 2), emptyPage, errors),
        safe(() => books.searchBooks("fiction", { field: "subject", orderBy: "newest" }), emptyPage, errors),
      ]);
      return { section, items: interleave([keep(movies.items), keep(tracks.items), keep(bookRes.items), keep(series.items)]).slice(0, 24), errors };
    }
    case "editorial": {
      const feeds = await Promise.all(EDITORIAL.map((e) => moodFeed(e.mood, o).catch(() => null)));
      return {
        section,
        collections: EDITORIAL.map((e, i) => {
          const f = feeds[i];
          const items = f ? interleave([f.movies, f.music, f.series, f.books]).map((r) => r.item) : [];
          return { ...e, items: keep(items).slice(0, 10) };
        }),
        errors,
      };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Mood Match builder: mood + category + energy + desired experience   */
/* ------------------------------------------------------------------ */

/** Desired experiences (names in the "match.exp" dictionary). */
export const EXPERIENCES = {
  comfort: { themes: ["calm", "joy", "nostalgia"] },
  intense: { themes: ["mystery", "adventure", "scifi"] },
  thoughtful: { themes: ["philosophy", "history", "melancholy"] },
  escape: { themes: ["fantasy", "dreamy", "travel"] },
  inspiring: { themes: ["inspiration", "coming-of-age", "joy"] },
} as const satisfies Record<string, { themes: Theme[] }>;
export type Experience = keyof typeof EXPERIENCES;

/**
 * Candidates come from the chosen mood's live feed plus, when the requested energy differs,
 * the feed of the mood whose energy is closest; they are then re-ranked against a seed made
 * of the mood's themes and the desired experience.
 */
export async function moodMatch(o: RecOptions & { mood: MoodId; category?: Category; energy?: number; experience?: Experience }) {
  const m = MOOD_BY_ID[o.mood];
  const energy = o.energy ?? m.energy;
  const partner = Math.abs(energy - m.energy) >= 2
    ? [...MOODS].filter((x) => x.id !== m.id).sort((a, b) => Math.abs(a.energy - energy) - Math.abs(b.energy - energy))[0]
    : null;
  const feeds = await Promise.all([moodFeed(m.id, o), partner ? moodFeed(partner.id, o) : null]);
  const cats: Category[] = o.category ? [o.category] : ["music", "movies", "series", "books"];
  const pool = feeds.flatMap((f) => (f ? cats.flatMap((c) => f[c].map((r) => r.item)) : []));
  const exp = o.experience ? EXPERIENCES[o.experience] : null;
  const seed: ContentItem = {
    ref: "mood:match", provider: "tmdb", kind: "movie", category: o.category ?? "movies", providerId: "match",
    title: serverT()("catalog.seed.combo", { combo: serverT()(`moods.${m.id}.name`) + (o.experience ? ` · ${serverT()(`match.exp.${o.experience}`)}` : "") }),
    genres: [], keywords: [...m.themes, ...(exp?.themes ?? [])], creators: [],
  };
  return {
    mood: m,
    blendedWith: partner,
    recommendations: await rank(seed, pool, { profile: o.profile, exclude: new Set(o.exclude), limit: 24, serendipity: 0.1 }),
    errors: feeds.flatMap((f) => f?.errors ?? []),
  };
}

/**
 * DESCUBRIMIENTO: works that keep the core of the user's taste but come from creators they have
 * never saved or rated, and lean on the SECONDARY dimensions of their profile (facets they like
 * but have explored less). Controlled diversity: a novelty quota per category and per creator.
 */
export async function discovery(profile: TasteProfile | null, exclude: string[] = []) {
  const errors: string[] = [];
  const taste = profile?.sem ?? null;
  if (!taste || taste.signals < 3) {
    return { ready: false, signals: taste?.signals ?? 0, anchor: [] as string[], explore: [] as string[], recommendations: [] as Recommendation[], errors };
  }
  const dims = Object.entries(taste.pos).sort((a, b) => b[1] - a[1]);
  const anchor = dims.slice(0, 3).map(([d]) => d);
  const explore = dims.slice(3, 9).map(([d]) => d);
  // Exploration vector: keep the anchor, lift the secondary facets.
  const v: Record<string, number> = {};
  for (const [d, w] of dims) v[d] = Math.min(1, explore.includes(d) ? w * 1.8 : anchor.includes(d) ? w * 0.8 : w);
  const exploreV = Object.fromEntries(explore.map((d) => [d, taste.pos[d]]));
  const themes = themesForVector(exploreV, 3) as Theme[];
  const styles = musicStylesForVector(exploreV, 3);
  const subjects = bookSubjectsForVector(exploreV, 2);

  const [movies, series, music, bookItems] = await Promise.all([
    themes.length ? screenByThemes("movie", themes, {}, errors) : Promise.resolve([]),
    themes.length ? screenByThemes("tv", themes, {}, errors) : Promise.resolve([]),
    Promise.all(styles.map((g) => safe(() => deezer.tracksForStyle(g, 15), [], errors))).then((x) => x.flat()),
    Promise.all(subjects.map((sub) => safe(() => books.searchBooks(sub, { field: "subject" }), emptyPage, errors))).then((x) =>
      x.flatMap((pg, i) => pg.items.map((b) => (b.genres.length ? b : { ...b, genres: [subjects[i]] }))),
    ),
  ]);
  const known = new Set(taste.knownCreators.map((c) => c.toLowerCase()));
  const fresh = (c: ContentItem[]) => c.filter((i) => !i.creators.some((x) => known.has(x.toLowerCase())));
  const seed: ContentItem = { ref: "mood:discovery", provider: "tmdb", kind: "movie", category: "movies", providerId: "discovery", title: serverT()("catalog.seed.favorites"), genres: [], keywords: [], creators: [] };
  const seedSem = virtualSemantics(seed, v);
  const ex = new Set(exclude);
  const r = (c: ContentItem[]) => rank(seed, fresh(c), { profile, exclude: ex, limit: 4, serendipity: 0.35, seedSem });
  const recs = interleave(await Promise.all([r(movies), r(series), r(music), r(bookItems)]));
  return { ready: true, signals: taste.signals, anchor, explore, recommendations: recs, errors };
}
