import { genreName } from "@/lib/recommendations/labels";
import "server-only";
import { fetchJson, memo } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page, type Person } from "@/types/content";
import { requestLocale } from "@/lib/i18n-request";
import type { Locale } from "@/i18n/config";

/**
 * Wikidata + Wikipedia — open movie data (no key), used for movies whenever TMDB is not configured.
 *  - Search: Wikidata CirrusSearch restricted to "instance of: film" (P31=Q11424).
 *  - Lists / genre / year / language / person filters: Wikidata Query Service (SPARQL),
 *    ranked by number of Wikipedia editions (sitelinks) as an open popularity signal.
 *  - Posters: the English Wikipedia article's lead image (PageImages API); synopsis: Spanish
 *    Wikipedia intro (English as fallback). Text is CC BY-SA, Wikidata is CC0.
 *  - Wikimedia requires an identifying User-Agent.
 */

const UA = "MOOD-discovery/1.0 (https://github.com/renecerpo07-sketch/mood-discovery)";
const HEADERS = { "User-Agent": UA, "Api-User-Agent": UA };
const PAGE = 20;

async function mwApi<T>(host: string, params: Record<string, string | number>, ttl = 21600) {
  const u = new URL(`https://${host}/w/api.php`);
  for (const [k, v] of Object.entries({ ...params, format: "json", formatversion: 2 })) u.searchParams.set(k, String(v));
  return fetchJson<T>(u.toString(), { provider: "wikidata", ttl, headers: HEADERS });
}

async function sparql(query: string, ttl = 43200): Promise<Record<string, { value: string }>[]> {
  const u = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`;
  const data = await fetchJson<{ results: { bindings: Record<string, { value: string }>[] } }>(u, {
    provider: "wikidata",
    ttl,
    timeoutMs: 25000,
    retries: 1,
    headers: { ...HEADERS, Accept: "application/sparql-results+json" },
  });
  return data.results.bindings;
}

/* ---------- static maps (verified Q-ids) ---------- */

/** TMDB movie genre ids (used by MOOD's moods/taxonomy/filters) → Wikidata film genres. */
export const TMDB_MOVIE_GENRE_TO_Q: Record<string, string> = {
  "28": "Q188473", "12": "Q319221", "16": "Q202866", "35": "Q157443", "80": "Q959790", "99": "Q93204", "18": "Q130232",
  "10751": "Q1361932", "14": "Q157394", "36": "Q17013749", "27": "Q200092", "10402": "Q842256", "9648": "Q1200678",
  "10749": "Q1054574", "878": "Q471839", "53": "Q2484376", "10752": "Q369747", "37": "Q172980",
};

const MOVIE_GENRE_KEYS: [number, string][] = [
  [28, "action"], [12, "adventure"], [16, "animation"], [35, "comedy"], [80, "crime"], [99, "documentary"], [18, "drama"], [10751, "family"],
  [14, "fantasy"], [36, "history"], [27, "horror"], [10402, "music"], [9648, "mystery"], [10749, "romance"], [878, "scifi"], [53, "thriller"],
  [10752, "war"], [37, "western"],
];
/** Movie genres with TMDB-compatible ids; names follow the UI language. */
export const movieGenres = () => MOVIE_GENRE_KEYS.map(([id, k]) => ({ id, name: genreName(k) }));

const GENRE_KEY_BY_Q = new Map(
  Object.entries(TMDB_MOVIE_GENRE_TO_Q).map(([tmdbId, q]) => [q, MOVIE_GENRE_KEYS.find(([id]) => String(id) === tmdbId)![1]]),
);

export const LANG_TO_Q: Record<string, string> = { es: "Q1321", en: "Q1860", fr: "Q150", it: "Q652", de: "Q188", pt: "Q5146", ja: "Q5287", ko: "Q9176" };
const Q_TO_LANG = Object.fromEntries(Object.entries(LANG_TO_Q).map(([k, v]) => [v, k]));

/* ---------- raw types ---------- */
interface Snak { mainsnak: { datavalue?: { value: unknown } } }
interface Entity {
  id: string;
  missing?: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  claims?: Record<string, Snak[]>;
  sitelinks?: Record<string, { title: string }>;
}

const qids = (e: Entity, p: string, max = 99) =>
  (e.claims?.[p] ?? [])
    .map((c) => (c.mainsnak.datavalue?.value as { id?: string } | undefined)?.id)
    .filter((x): x is string => Boolean(x))
    .slice(0, max);
// Label languages per interface language. Wikidata keeps many labels only once under "mul" (multilingual).
const WD_LANGS: Record<Locale, string[]> = { es: ["es"], en: ["en"], zh: ["zh-hans", "zh-cn", "zh"], ja: ["ja"], ru: ["ru"] };
const WIKI: Record<Locale, string> = { es: "eswiki", en: "enwiki", zh: "zhwiki", ja: "jawiki", ru: "ruwiki" };
const labelLangs = () => [...new Set([...WD_LANGS[requestLocale()], "mul", "es", "en"])];
const label = (e?: Entity) => {
  for (const l of labelLangs()) {
    const v = e?.labels?.[l]?.value;
    if (v) return v;
  }
  return null;
};

/** Make Wikidata genre labels read naturally: "película de comedia" → "Comedia", "drama film" → "Drama". */
export function cleanGenre(s: string) {
  const t = s
    .replace(/^(película|pelicula|cine|filme)s?\s+(de\s+|del\s+)?/i, "")
    .replace(/\s+(film|movie)s?$/i, "")
    .trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

async function entities(ids: string[], props: string, extra: Record<string, string> = {}): Promise<Map<string, Entity>> {
  const out = new Map<string, Entity>();
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const data = await mwApi<{ entities: Record<string, Entity> }>("www.wikidata.org", { action: "wbgetentities", ids: chunk.join("|"), props, languages: labelLangs().join("|"), ...extra });
    for (const [k, v] of Object.entries(data.entities ?? {})) if (!v.missing) out.set(k, v);
  }
  return out;
}

/** Lead images of English Wikipedia articles (film posters), keyed by the requested title. */
async function posters(titles: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < titles.length; i += 50) {
    const chunk = titles.slice(i, i + 50);
    try {
      const data = await mwApi<{
        query?: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[]; pages?: { title: string; thumbnail?: { source: string } }[] };
      }>("en.wikipedia.org", { action: "query", redirects: 1, prop: "pageimages", piprop: "thumbnail", pithumbsize: 500, pilicense: "any", titles: chunk.join("|") });
      const byTitle = new Map((data.query?.pages ?? []).map((p) => [p.title, p.thumbnail?.source]));
      const resolve = (t: string) => {
        let cur = t;
        for (const n of data.query?.normalized ?? []) if (n.from === cur) cur = n.to;
        for (const r of data.query?.redirects ?? []) if (r.from === cur) cur = r.to;
        return cur;
      };
      for (const t of chunk) {
        const src = byTitle.get(resolve(t));
        if (src) out.set(t, src.replace(/\?.*$/, ""));
      }
    } catch {
      /* posters are optional */
    }
  }
  return out;
}

function firstDate(e: Entity) {
  const times = (e.claims?.P577 ?? [])
    .map((c) => c.mainsnak.datavalue?.value as { time?: string; precision?: number } | undefined)
    .filter((v): v is { time: string; precision: number } => Boolean(v?.time))
    .sort((a, b) => a.time.localeCompare(b.time));
  const t = times[0];
  if (!t) return { year: null, date: null };
  const iso = t.time.replace(/^\+/, "").slice(0, 10);
  return { year: Number(iso.slice(0, 4)) || null, date: t.precision >= 11 ? iso : null };
}

/** Turn Wikidata film entities into ContentItems (one extra call for labels, one for posters). */
async function hydrate(ids: string[], detail = false): Promise<ContentItem[]> {
  if (!ids.length) return [];
  const films = await entities(ids, "labels|descriptions|claims|sitelinks", { sitefilter: [...new Set([WIKI[requestLocale()], "eswiki", "enwiki"])].join("|") });
  const refIds = new Set<string>();
  for (const e of films.values()) {
    [...qids(e, "P136", 6), ...qids(e, "P57", 3), ...qids(e, "P364", 1), ...qids(e, "P921", 6), ...qids(e, "P840", 3)].forEach((q) => refIds.add(q));
    if (detail) [...qids(e, "P58", 3), ...qids(e, "P161", 14), ...qids(e, "P495", 2)].forEach((q) => refIds.add(q));
    else qids(e, "P161", 4).forEach((q) => refIds.add(q));
  }
  const enTitles = [...films.values()].map((e) => e.sitelinks?.enwiki?.title).filter((t): t is string => Boolean(t));
  const [labels, images] = await Promise.all([
    entities([...refIds], "labels").catch(() => new Map<string, Entity>()),
    posters(enTitles),
  ]);
  const L = (q: string) => label(labels.get(q));

  return ids
    .map((id) => films.get(id))
    .filter((e): e is Entity => Boolean(e))
    .map((e) => {
      const title = label(e) ?? e.id;
      const { year, date } = firstDate(e);
      const directors = qids(e, "P57", 3).map(L).filter((x): x is string => Boolean(x));
      const writers = qids(e, "P58", 3).map(L).filter((x): x is string => Boolean(x));
      const genres = qids(e, "P136", 6)
        .map((q) => (GENRE_KEY_BY_Q.has(q) ? genreName(GENRE_KEY_BY_Q.get(q)!) : null) ?? (L(q) ? cleanGenre(L(q)!) : null))
        .filter((x): x is string => Boolean(x));
      const keywords = [...qids(e, "P921", 6), ...qids(e, "P840", 3)].map(L).filter((x): x is string => Boolean(x));
      const cast: Person[] = qids(e, "P161", detail ? 14 : 4)
        .map((q) => L(q))
        .filter((x): x is string => Boolean(x))
        .map((name) => ({ name }));
      const lang = qids(e, "P364", 1)[0];
      const originalTitle = (e.claims?.P1476?.[0]?.mainsnak.datavalue?.value as { text?: string } | undefined)?.text ?? null;
      const runtime = e.claims?.P2047?.[0]?.mainsnak.datavalue?.value as { amount?: string; unit?: string } | undefined;
      const es = e.sitelinks?.eswiki?.title;
      const en = e.sitelinks?.enwiki?.title;
      const item: ContentItem = {
        ref: makeRef("wikidata", "movie", e.id),
        provider: "wikidata",
        kind: "movie",
        category: "movies",
        providerId: e.id,
        title,
        originalTitle: originalTitle && originalTitle !== title ? originalTitle : null,
        subtitle: directors.join(", ") || null,
        description: e.descriptions?.es?.value ?? e.descriptions?.en?.value ?? null,
        image: en ? images.get(en) ?? null : null,
        year,
        releaseDate: date,
        genres,
        keywords,
        creators: [...new Set([...directors, ...writers])],
        cast,
        language: lang ? Q_TO_LANG[lang] ?? null : null,
        externalUrl: es
          ? `https://es.wikipedia.org/wiki/${encodeURIComponent(es.replace(/ /g, "_"))}`
          : en
            ? `https://en.wikipedia.org/wiki/${encodeURIComponent(en.replace(/ /g, "_"))}`
            : `https://www.wikidata.org/wiki/${e.id}`,
        meta: {
          runtime: runtime?.amount && runtime.unit?.endsWith("/Q7727") ? Math.round(Number(runtime.amount)) : null,
          writers: writers.join(", ") || null,
          country: detail ? qids(e, "P495", 2).map(L).filter(Boolean).join(", ") || null : null,
          imdb: (e.claims?.P345?.[0]?.mainsnak.datavalue?.value as string | undefined) ?? null,
          eswiki: es ?? null,
          enwiki: en ?? null,
          localwiki: e.sitelinks?.[WIKI[requestLocale()]]?.title ?? null,
        },
      };
      return item;
    });
}

/** Wikipedia intro as synopsis: the interface language first, then English, then Spanish. */
async function synopsis(es?: string | null, en?: string | null, local?: string | null) {
  const loc = requestLocale();
  const order: [string, string | null | undefined][] = [[`${loc}.wikipedia.org`, loc === "es" ? es : loc === "en" ? en : local], ["en.wikipedia.org", en], ["es.wikipedia.org", es]];
  for (const [host, title] of order) {
    if (!title) continue;
    try {
      const data = await mwApi<{ query?: { pages?: { extract?: string }[] } }>(host, { action: "query", prop: "extracts", exintro: 1, explaintext: 1, exsentences: 8, redirects: 1, titles: title }, 86400);
      const text = data.query?.pages?.[0]?.extract?.trim();
      if (text) return text;
    } catch {
      /* try the next language */
    }
  }
  return null;
}

/* ---------- public API ---------- */

export async function search(q: string, page = 1, opts: { year?: number } = {}): Promise<Page<ContentItem>> {
  const data = await mwApi<{ query: { searchinfo?: { totalhits: number }; search: { title: string }[] } }>(
    "www.wikidata.org",
    { action: "query", list: "search", srsearch: `haswbstatement:P31=Q11424 ${q}`, srlimit: PAGE, sroffset: (page - 1) * PAGE },
    3600,
  );
  let items = await hydrate(data.query.search.map((s) => s.title));
  if (opts.year) items = items.filter((i) => i.year === opts.year);
  const total = Math.min(data.query.searchinfo?.totalhits ?? items.length, 1000);
  const totalPages = Math.max(1, Math.ceil(total / PAGE));
  return { items, page, totalPages, totalResults: total, hasMore: page < totalPages };
}

export interface FilmFilters {
  /** TMDB genre ids: "|" = any of, "," = all of. */
  genre?: string;
  year?: number;
  language?: string;
  sort?: "popularity.desc" | "vote_average.desc" | "primary_release_date.desc" | "first_air_date.desc";
  list?: "popular" | "top_rated" | "trending";
  person?: string;
  page?: number;
}

/** Build the SPARQL for a filtered, ranked film list. Exported for tests. */
export function filmQuery(f: FilmFilters) {
  const page = f.page ?? 1;
  const lines = ["?f wdt:P31 wd:Q11424; wikibase:sitelinks ?sl; wdt:P577 ?d."];
  const ids = (f.genre ?? "").split(/[|,]/).map((g) => TMDB_MOVIE_GENRE_TO_Q[g]).filter(Boolean);
  if (ids.length && f.genre!.includes(",")) ids.forEach((q) => lines.push(`?f wdt:P136/wdt:P279? wd:${q}.`));
  else if (ids.length) lines.push(`?f wdt:P136/wdt:P279? ?g. VALUES ?g { ${ids.map((q) => `wd:${q}`).join(" ")} }`);
  if (f.language && LANG_TO_Q[f.language]) lines.push(`?f wdt:P364 wd:${LANG_TO_Q[f.language]}.`);
  const person = f.person && /^Q\d+$/.test(f.person) ? f.person : null;
  if (person) {
    lines.push(`?f (wdt:P57|wdt:P161|wdt:P58) wd:${person}.`);
    // Films the person directed come before the ones they only appear in.
    lines.push(`BIND(IF(EXISTS { ?f wdt:P57 wd:${person} }, 1, 0) AS ?dir)`);
  }
  const filtered = ids.length || f.language || f.year || f.person;
  const byDate = f.sort === "primary_release_date.desc" || f.sort === "first_air_date.desc";
  // Newest first must not surface announced-but-unreleased films.
  if (byDate) lines.push("FILTER(?d <= NOW())");
  const minLinks = f.person ? 0 : filtered ? 6 : f.list === "top_rated" ? 60 : 20;
  lines.push(`FILTER(?sl >= ${minLinks})`);
  if (f.year) lines.push(`FILTER(YEAR(?d) = ${Math.trunc(f.year)})`);
  else if (!filtered && f.list !== "top_rated") {
    const from = new Date().getUTCFullYear() - (f.list === "trending" ? 2 : 5);
    lines.push(`FILTER(?d >= "${from}-01-01T00:00:00Z"^^xsd:dateTime)`);
  }
  const select = person ? "?f (MAX(?sl) AS ?s) (MIN(?d) AS ?date) (MAX(?dir) AS ?directed)" : "?f (MAX(?sl) AS ?s) (MIN(?d) AS ?date)";
  const order = `${person ? "DESC(?directed) " : ""}${byDate ? "DESC(?date)" : "DESC(?s)"}`;
  return `SELECT ${select} WHERE { ${lines.join(" ")} } GROUP BY ?f ORDER BY ${order} LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`;
}

export async function discover(f: FilmFilters = {}): Promise<Page<ContentItem>> {
  const page = f.page ?? 1;
  const rows = await sparql(filmQuery(f));
  const ids = rows.map((r) => r.f.value.split("/").pop()!).filter((id) => /^Q\d+$/.test(id));
  const items = await hydrate(ids);
  const hasMore = rows.length === PAGE && page < 25;
  return { items, page, totalPages: hasMore ? page + 1 : page, totalResults: (page - 1) * PAGE + items.length + (hasMore ? PAGE : 0), hasMore };
}

/** Films of a person (director, actor or writer), most notable first. */
export async function personWorks(name: string): Promise<ContentItem[]> {
  const data = await mwApi<{ query: { search: { title: string }[] } }>("www.wikidata.org", { action: "query", list: "search", srsearch: `haswbstatement:P31=Q5 ${name}`, srlimit: 1 }, 21600);
  const person = data.query.search[0]?.title;
  if (!person) return [];
  return (await discover({ person, page: 1 })).items;
}

export async function details(id: string) {
  return memo(`wikidata:detail:${id}:${requestLocale()}`, 21600, async () => {
    const [item] = await hydrate([id], true);
    if (!item) return null;
    const text = await synopsis(item.meta?.eswiki as string | null, item.meta?.enwiki as string | null, item.meta?.localwiki as string | null);
    // Same director → the most natural "related" list Wikidata can give.
    const director = await (async () => {
      const film = await entities([id], "claims");
      return qids(film.get(id)!, "P57", 1)[0];
    })().catch(() => undefined);
    const related = director ? (await discover({ person: director }).catch(() => ({ items: [] as ContentItem[] }))).items.filter((i) => i.providerId !== id) : [];
    return { item: { ...item, description: text ?? item.description }, related };
  });
}

/* ------------------------------------------------------------------ */
/* Semantic enrichment (verified labels in English for MOOD's analyzer) */
/* ------------------------------------------------------------------ */

const qOf = (uri: string) => uri.split("/").pop()!;
const safeIds = (ids: string[], re: RegExp) => [...new Set(ids.filter((x) => re.test(x)))].sort();
/** Very broad genres: shared by thousands of artists, so they say little about two specific artists. */
export const GENERIC_MUSIC_GENRES = new Set([
  "Q11399", "Q37073", "Q45981", "Q183504", "Q842324", "Q11401", "Q9778", "Q11366", "Q211756", "Q188450", "Q6010", "Q484641", "Q1640319",
  "Q58339", "Q850412", "Q164444", "Q83440", "Q8341", "Q131272",
]);

export interface ArtistTags { qid: string; genres: { q: string; label: string }[] }

/** Wikidata genres of Deezer artists (P2722 = Deezer artist ID), in one SPARQL call per 60 ids. */
export async function artistGenresByDeezerIds(ids: string[]): Promise<Map<string, ArtistTags>> {
  const list = safeIds(ids, /^\d{1,12}$/);
  const out = new Map<string, ArtistTags>();
  for (let i = 0; i < list.length; i += 60) {
    const chunk = list.slice(i, i + 60);
    const rows = await memo(`wd:artistgenres:${chunk.join(",")}`, 86400, () =>
      sparql(`SELECT ?dz ?a ?g ?gLabel WHERE { VALUES ?dz { ${chunk.map((d) => `"${d}"`).join(" ")} } ?a wdt:P2722 ?dz . OPTIONAL { ?a wdt:P136 ?g } SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }`, 86400),
    );
    for (const r of rows) {
      const dz = r.dz.value;
      const cur = out.get(dz) ?? { qid: qOf(r.a.value), genres: [] };
      if (r.g && r.gLabel && !cur.genres.some((g) => g.q === qOf(r.g.value))) cur.genres.push({ q: qOf(r.g.value), label: r.gLabel.value });
      out.set(dz, cur);
    }
  }
  return out;
}

/** Deezer artists who share the given (specific) Wikidata genres, scored by how many they share. */
export async function artistsSharingGenres(genres: { q: string }[], excludeDeezer: string[] = [], perGenre = 14): Promise<{ deezerId: string; name: string; shared: number }[]> {
  const specific = genres.filter((g) => !GENERIC_MUSIC_GENRES.has(g.q));
  const pick = (specific.length >= 2 ? specific : genres).slice(0, 6);
  const lists = await Promise.all(
    pick.map((g) =>
      memo(`wd:genreartists:${g.q}:${perGenre}`, 86400, () =>
        sparql(`SELECT ?dz ?aLabel ?sl WHERE { ?a wdt:P136 wd:${g.q}; wdt:P2722 ?dz; wikibase:sitelinks ?sl . SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } } ORDER BY DESC(?sl) LIMIT ${perGenre}`, 86400),
      ).catch(() => [] as Record<string, { value: string }>[]),
    ),
  );
  const score = new Map<string, { deezerId: string; name: string; shared: number }>();
  lists.forEach((rows, i) => {
    const w = GENERIC_MUSIC_GENRES.has(pick[i].q) ? 0.3 : 1;
    for (const r of rows) {
      const id = r.dz.value;
      if (excludeDeezer.includes(id) || !/^\d+$/.test(id)) continue;
      const cur = score.get(id) ?? { deezerId: id, name: r.aLabel?.value ?? id, shared: 0 };
      cur.shared += w;
      score.set(id, cur);
    }
  });
  return [...score.values()].sort((a, b) => b.shared - a.shared);
}

/** English labels of a film's genres (P136), main subjects (P921) and movements (P135). */
export async function filmTags(ids: string[]): Promise<Map<string, string[]>> {
  const list = safeIds(ids, /^Q\d+$/);
  const out = new Map<string, string[]>();
  for (let i = 0; i < list.length; i += 50) {
    const chunk = list.slice(i, i + 50);
    const rows = await memo(`wd:filmtags:${chunk.join(",")}`, 86400, () =>
      sparql(`SELECT ?f ?xLabel WHERE { VALUES ?f { ${chunk.map((q) => `wd:${q}`).join(" ")} } ?f wdt:P136|wdt:P921|wdt:P135 ?x . SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }`, 86400),
    );
    for (const r of rows) {
      const q = qOf(r.f.value);
      if (!r.xLabel?.value || /^Q\d+$/.test(r.xLabel.value)) continue;
      out.set(q, [...(out.get(q) ?? []), r.xLabel.value]);
    }
  }
  return out;
}

/** Broad film genres excluded when looking for films that share specific traits. */
const GENERIC_FILM = ["Q130232", "Q157443", "Q188473", "Q959790", "Q2484376", "Q1054574", "Q319221", "Q1200678", "Q200092", "Q471839", "Q157394", "Q202866", "Q93204", "Q1361932", "Q842256", "Q172980", "Q369747", "Q17013749", "Q645928", "Q24925", "Q1033891"];

/** Films by OTHER directors that share specific genres, main subjects or movements with a film. */
export async function filmsSharingTraits(id: string, limit = 30): Promise<ContentItem[]> {
  if (!/^Q\d+$/.test(id)) return [];
  const rows = await memo(`wd:filmtraits:${id}:${limit}`, 86400, () =>
    sparql(
      `SELECT ?f (COUNT(DISTINCT ?x) AS ?n) (MAX(?sl) AS ?s) WHERE { wd:${id} wdt:P136|wdt:P921|wdt:P135 ?x . FILTER(?x NOT IN (${GENERIC_FILM.map((q) => `wd:${q}`).join(", ")})) ?f wdt:P136|wdt:P921|wdt:P135 ?x . ?f wdt:P31 wd:Q11424; wikibase:sitelinks ?sl . FILTER(?f != wd:${id}) FILTER(?sl >= 10) FILTER NOT EXISTS { wd:${id} wdt:P57 ?d . ?f wdt:P57 ?d } } GROUP BY ?f ORDER BY DESC(?n) DESC(?s) LIMIT ${limit}`,
      86400,
    ),
  );
  return hydrate(rows.map((r) => qOf(r.f.value)));
}

/** Very broad TV genres (hundreds to thousands of series each). */
const GENERIC_TV = new Set(["Q1366112", "Q9335577", "Q67175872", "Q140472311", "Q98526245", "Q343782", "Q56064758"]);

/** English genre / main subject / movement labels of TV series, keyed by TVmaze id (P8600). */
export async function seriesTagsByTvmazeIds(ids: string[]): Promise<Map<string, { q: string; label: string }[]>> {
  const list = safeIds(ids, /^\d{1,9}$/);
  const out = new Map<string, { q: string; label: string }[]>();
  for (let i = 0; i < list.length; i += 60) {
    const chunk = list.slice(i, i + 60);
    const rows = await memo(`wd:seriestags:${chunk.join(",")}`, 86400, () =>
      sparql(`SELECT ?tv ?x ?xLabel WHERE { VALUES ?tv { ${chunk.map((d) => `"${d}"`).join(" ")} } ?s wdt:P8600 ?tv . ?s wdt:P136|wdt:P921|wdt:P135 ?x . SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }`, 86400),
    );
    for (const r of rows) {
      if (!r.xLabel?.value || /^Q\d+$/.test(r.xLabel.value)) continue;
      const cur = out.get(r.tv.value) ?? [];
      if (!cur.some((x) => x.q === qOf(r.x.value))) cur.push({ q: qOf(r.x.value), label: r.xLabel.value });
      out.set(r.tv.value, cur);
    }
  }
  return out;
}

/** TVmaze ids of OTHER series sharing specific genres / subjects / movements, best first. */
export async function seriesSharingTraits(traits: { q: string }[], excludeTvmaze: string[] = [], perTrait = 15) {
  const specific = traits.filter((t) => !GENERIC_TV.has(t.q)).slice(0, 6);
  const lists = await Promise.all(
    specific.map((t) =>
      memo(`wd:traitseries:${t.q}:${perTrait}`, 86400, () =>
        sparql(`SELECT ?tv ?sl WHERE { ?s wdt:P136|wdt:P921|wdt:P135 wd:${t.q}; wdt:P8600 ?tv; wikibase:sitelinks ?sl . } ORDER BY DESC(?sl) LIMIT ${perTrait}`, 86400),
      ).catch(() => [] as Record<string, { value: string }>[]),
    ),
  );
  const score = new Map<string, number>();
  for (const rows of lists) for (const r of rows) if (!excludeTvmaze.includes(r.tv.value)) score.set(r.tv.value, (score.get(r.tv.value) ?? 0) + 1);
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
