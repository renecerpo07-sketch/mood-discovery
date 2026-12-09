import "server-only";
import { fetchJson, memo } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page, type Person } from "@/types/content";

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

export const MOVIE_GENRES: { id: number; name: string }[] = [
  { id: 28, name: "Acción" }, { id: 12, name: "Aventura" }, { id: 16, name: "Animación" }, { id: 35, name: "Comedia" },
  { id: 80, name: "Crimen" }, { id: 99, name: "Documental" }, { id: 18, name: "Drama" }, { id: 10751, name: "Familia" },
  { id: 14, name: "Fantasía" }, { id: 36, name: "Historia" }, { id: 27, name: "Terror" }, { id: 10402, name: "Música" },
  { id: 9648, name: "Misterio" }, { id: 10749, name: "Romance" }, { id: 878, name: "Ciencia ficción" }, { id: 53, name: "Suspense" },
  { id: 10752, name: "Bélica" }, { id: 37, name: "Western" },
];

const GENRE_NAME_BY_Q = new Map(
  Object.entries(TMDB_MOVIE_GENRE_TO_Q).map(([tmdbId, q]) => [q, MOVIE_GENRES.find((g) => String(g.id) === tmdbId)!.name]),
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
// Wikidata keeps many labels only once under "mul" (multilingual): second choice after Spanish.
const label = (e?: Entity) => e?.labels?.es?.value ?? e?.labels?.mul?.value ?? e?.labels?.en?.value ?? null;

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
    const data = await mwApi<{ entities: Record<string, Entity> }>("www.wikidata.org", { action: "wbgetentities", ids: chunk.join("|"), props, languages: "es|mul|en", ...extra });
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
  const films = await entities(ids, "labels|descriptions|claims|sitelinks", { sitefilter: "eswiki|enwiki" });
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
        .map((q) => GENRE_NAME_BY_Q.get(q) ?? (L(q) ? cleanGenre(L(q)!) : null))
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
        },
      };
      return item;
    });
}

/** Wikipedia intro as synopsis (Spanish first). */
async function synopsis(es?: string | null, en?: string | null) {
  for (const [host, title] of [["es.wikipedia.org", es], ["en.wikipedia.org", en]] as const) {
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
  return memo(`wikidata:detail:${id}`, 21600, async () => {
    const [item] = await hydrate([id], true);
    if (!item) return null;
    const text = await synopsis(item.meta?.eswiki as string | null, item.meta?.enwiki as string | null);
    // Same director → the most natural "related" list Wikidata can give.
    const director = await (async () => {
      const film = await entities([id], "claims");
      return qids(film.get(id)!, "P57", 1)[0];
    })().catch(() => undefined);
    const related = director ? (await discover({ person: director }).catch(() => ({ items: [] as ContentItem[] }))).items.filter((i) => i.providerId !== id) : [];
    return { item: { ...item, description: text ?? item.description }, related };
  });
}
