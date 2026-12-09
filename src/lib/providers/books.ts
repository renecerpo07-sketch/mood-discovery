import "server-only";
import { env } from "@/lib/env";
import { fetchJson } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page } from "@/types/content";

/**
 * Books: Google Books API (primary) + Open Library (complement / fallback).
 * https://developers.google.com/books/docs/v1/using
 * https://openlibrary.org/developers/api
 * Bibliographic data is shown exactly as returned; nothing is invented.
 */

const GB = "https://www.googleapis.com/books/v1";
const OL = "https://openlibrary.org";
export const BOOKS_PAGE_SIZE = 20;

export type BookField = "all" | "title" | "author" | "isbn" | "subject" | "publisher";

const FIELD_PREFIX: Record<BookField, string> = {
  all: "",
  title: "intitle:",
  author: "inauthor:",
  isbn: "isbn:",
  subject: "subject:",
  publisher: "inpublisher:",
};

export function buildBooksQuery(q: string, field: BookField = "all") {
  const clean = q.trim().replace(/\s+/g, " ");
  if (field === "isbn") return `isbn:${clean.replace(/[^0-9Xx]/g, "")}`;
  if (field === "all") return clean;
  return `${FIELD_PREFIX[field]}"${clean.replace(/"/g, "")}"`;
}

/* ---------- Google Books ---------- */
interface GbVolume {
  id: string;
  volumeInfo: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    description?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    pageCount?: number;
    categories?: string[];
    averageRating?: number;
    ratingsCount?: number;
    language?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string; small?: string; medium?: string; large?: string };
    previewLink?: string;
    infoLink?: string;
    canonicalVolumeLink?: string;
  };
}

const stripHtml = (s?: string) => (s ? s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null);
const httpsify = (u?: string) => (u ? u.replace(/^http:/, "https:").replace("&edge=curl", "") : null);

/** Splits Google categories like "Fiction / Mystery & Detective / General" into tokens. */
export function splitCategories(categories: string[] = []) {
  const out = new Set<string>();
  for (const c of categories) {
    for (const part of c.split("/")) {
      const p = part.trim();
      if (p && !/^general$/i.test(p)) out.add(p);
    }
  }
  return [...out];
}

export function normalizeVolume(v: GbVolume): ContentItem {
  const i = v.volumeInfo ?? {};
  const isbn13 = i.industryIdentifiers?.find((x) => x.type === "ISBN_13")?.identifier;
  const isbn10 = i.industryIdentifiers?.find((x) => x.type === "ISBN_10")?.identifier;
  const img = i.imageLinks?.medium ?? i.imageLinks?.small ?? i.imageLinks?.thumbnail ?? i.imageLinks?.smallThumbnail;
  const year = i.publishedDate ? Number(i.publishedDate.slice(0, 4)) || null : null;
  return {
    ref: makeRef("gbooks", "book", v.id),
    provider: "gbooks",
    kind: "book",
    category: "books",
    providerId: v.id,
    title: i.subtitle ? `${i.title ?? "Sin título"}: ${i.subtitle}` : (i.title ?? "Sin título"),
    subtitle: i.authors?.join(", ") ?? null,
    description: stripHtml(i.description),
    image: httpsify(img),
    year,
    releaseDate: i.publishedDate ?? null,
    genres: splitCategories(i.categories),
    keywords: [],
    creators: i.authors ?? [],
    language: i.language ?? null,
    rating: i.averageRating ? i.averageRating * 2 : null,
    ratingCount: i.ratingsCount ?? null,
    externalUrl: i.canonicalVolumeLink ?? i.infoLink ?? null,
    meta: {
      publisher: i.publisher ?? null,
      pages: i.pageCount ?? null,
      isbn13: isbn13 ?? null,
      isbn10: isbn10 ?? null,
      previewLink: i.previewLink ?? null,
    },
  };
}

export interface BookSearchOptions {
  field?: BookField;
  language?: string; // ISO 639-1, e.g. "es"
  orderBy?: "relevance" | "newest";
  page?: number;
}

export async function searchBooks(q: string, opts: BookSearchOptions = {}): Promise<Page<ContentItem>> {
  const page = opts.page ?? 1;
  const u = new URL(`${GB}/volumes`);
  u.searchParams.set("q", buildBooksQuery(q, opts.field));
  u.searchParams.set("startIndex", String((page - 1) * BOOKS_PAGE_SIZE));
  u.searchParams.set("maxResults", String(BOOKS_PAGE_SIZE));
  u.searchParams.set("printType", "books");
  u.searchParams.set("orderBy", opts.orderBy ?? "relevance");
  if (opts.language) u.searchParams.set("langRestrict", opts.language);
  if (env.googleBooksKey) u.searchParams.set("key", env.googleBooksKey);

  try {
    const data = await fetchJson<{ totalItems: number; items?: GbVolume[] }>(u.toString(), { provider: "gbooks", ttl: 3600, retries: 0 }); // quota errors are daily: fall back to Open Library immediately
    const items = (data.items ?? []).map(normalizeVolume);
    const total = data.totalItems ?? 0;
    const totalPages = Math.ceil(total / BOOKS_PAGE_SIZE);
    if (items.length === 0 && page === 1) return searchOpenLibrary(q, opts);
    return { items: dedupeBooks(items), page, totalPages, totalResults: total, hasMore: items.length === BOOKS_PAGE_SIZE && page < totalPages };
  } catch (err) {
    // Google quota exhausted / outage → Open Library fallback
    if (page === 1) return searchOpenLibrary(q, opts);
    throw err;
  }
}

export async function getVolume(id: string) {
  const u = new URL(`${GB}/volumes/${id}`);
  if (env.googleBooksKey) u.searchParams.set("key", env.googleBooksKey);
  const v = await fetchJson<GbVolume>(u.toString(), { provider: "gbooks", ttl: 86400 });
  const item = normalizeVolume(v);
  // Complement with Open Library subjects when an ISBN is known.
  const isbn = (item.meta?.isbn13 ?? item.meta?.isbn10) as string | null;
  if (isbn) {
    const ol = await openLibraryByIsbn(isbn).catch(() => null);
    if (ol) {
      item.keywords = ol.subjects.slice(0, 20);
      item.meta = { ...item.meta, openLibraryUrl: ol.url };
    }
  }
  return item;
}

function dedupeBooks(items: ContentItem[]) {
  const seen = new Set<string>();
  return items.filter((b) => {
    const key = `${b.title.toLowerCase()}|${(b.creators[0] ?? "").toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* ---------- Open Library ---------- */
interface OlDoc {
  key: string; // "/works/OL123W"
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  subject?: string[];
  publisher?: string[];
  language?: string[];
  number_of_pages_median?: number;
  ratings_average?: number;
  ratings_count?: number;
}

const OL_LANG: Record<string, string> = { es: "spa", en: "eng", fr: "fre", de: "ger", it: "ita", pt: "por", ja: "jpn" };

export function normalizeOlDoc(d: OlDoc): ContentItem {
  const id = d.key.replace("/works/", "");
  return {
    ref: makeRef("openlibrary", "book", id),
    provider: "openlibrary",
    kind: "book",
    category: "books",
    providerId: id,
    title: d.title,
    subtitle: d.author_name?.join(", ") ?? null,
    description: null,
    image: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null,
    year: d.first_publish_year ?? null,
    genres: (d.subject ?? []).slice(0, 6),
    keywords: (d.subject ?? []).slice(0, 20),
    creators: d.author_name ?? [],
    language: d.language?.[0] ?? null,
    rating: d.ratings_average ? d.ratings_average * 2 : null,
    ratingCount: d.ratings_count ?? null,
    externalUrl: `${OL}${d.key}`,
    meta: {
      publisher: d.publisher?.[0] ?? null,
      pages: d.number_of_pages_median ?? null,
      isbn13: d.isbn?.find((x) => x.length === 13) ?? null,
      isbn10: d.isbn?.find((x) => x.length === 10) ?? null,
    },
  };
}

export async function searchOpenLibrary(q: string, opts: BookSearchOptions = {}): Promise<Page<ContentItem>> {
  const page = opts.page ?? 1;
  const u = new URL(`${OL}/search.json`);
  const field = opts.field ?? "all";
  const map: Record<BookField, string> = { all: "q", title: "title", author: "author", isbn: "isbn", subject: "subject", publisher: "publisher" };
  u.searchParams.set(map[field], q);
  u.searchParams.set("page", String(page));
  u.searchParams.set("limit", String(BOOKS_PAGE_SIZE));
  u.searchParams.set("fields", "key,title,author_name,first_publish_year,cover_i,isbn,subject,publisher,language,number_of_pages_median,ratings_average,ratings_count");
  if (opts.language && OL_LANG[opts.language]) u.searchParams.set("language", OL_LANG[opts.language]);
  const data = await fetchJson<{ numFound: number; docs: OlDoc[] }>(u.toString(), { provider: "openlibrary", ttl: 3600 });
  const totalPages = Math.ceil((data.numFound ?? 0) / BOOKS_PAGE_SIZE);
  return { items: data.docs.map(normalizeOlDoc), page, totalPages, totalResults: data.numFound ?? 0, hasMore: page < totalPages };
}

interface OlWork {
  key: string;
  title: string;
  description?: string | { value: string };
  subjects?: string[];
  covers?: number[];
  authors?: { author: { key: string } }[];
  first_publish_date?: string;
}

export async function getOpenLibraryWork(id: string): Promise<ContentItem> {
  const w = await fetchJson<OlWork>(`${OL}/works/${id}.json`, { provider: "openlibrary", ttl: 86400 });
  const authors = await Promise.all(
    (w.authors ?? []).slice(0, 3).map((a) =>
      fetchJson<{ name: string }>(`${OL}${a.author.key}.json`, { provider: "openlibrary", ttl: 86400 }).then((x) => x.name).catch(() => null),
    ),
  );
  const names = authors.filter(Boolean) as string[];
  const desc = typeof w.description === "string" ? w.description : w.description?.value;
  const year = w.first_publish_date ? Number(w.first_publish_date.match(/\d{4}/)?.[0]) || null : null;
  return {
    ref: makeRef("openlibrary", "book", id),
    provider: "openlibrary",
    kind: "book",
    category: "books",
    providerId: id,
    title: w.title,
    subtitle: names.join(", ") || null,
    description: desc ?? null,
    image: w.covers?.[0] ? `https://covers.openlibrary.org/b/id/${w.covers[0]}-L.jpg` : null,
    year,
    genres: (w.subjects ?? []).slice(0, 6),
    keywords: (w.subjects ?? []).slice(0, 20),
    creators: names,
    externalUrl: `${OL}/works/${id}`,
    meta: {},
  };
}

async function openLibraryByIsbn(isbn: string) {
  const data = await fetchJson<Record<string, { url: string; subjects?: { name: string }[] }>>(
    `${OL}/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
    { provider: "openlibrary", ttl: 86400, retries: 0, timeoutMs: 5000 },
  );
  const rec = data[`ISBN:${isbn}`];
  if (!rec) return null;
  return { url: rec.url, subjects: (rec.subjects ?? []).map((s) => s.name) };
}
