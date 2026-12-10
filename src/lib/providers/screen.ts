import "server-only";
import { env } from "@/lib/env";
import * as tmdb from "./tmdb";
import * as tvmaze from "./tvmaze";
import * as wikidata from "./wikidata";
import type { ContentItem, Page } from "@/types/content";

/**
 * Movies & series facade. TMDB is used when a token is configured (richest data);
 * otherwise MOOD falls back to open sources that need no key:
 *   movies → Wikidata + Wikipedia, series → TVmaze.
 * Genre filters always use TMDB's numeric genre ids; the fallbacks translate them.
 */

export type Media = "movie" | "tv";
export type Source = "tmdb" | "wikidata" | "tvmaze";

export const usingTmdb = () => Boolean(env.tmdbToken || env.tmdbKey);
export const source = (media: Media): Source => (usingTmdb() ? "tmdb" : media === "movie" ? "wikidata" : "tvmaze");

export interface Filters extends tmdb.DiscoverFilters {
  list?: "popular" | "top_rated" | "trending";
}

export async function search(media: Media, q: string, page = 1, opts: { year?: number } = {}): Promise<Page<ContentItem>> {
  const s = source(media);
  if (s === "tmdb") return tmdb.search(media, q, page, opts);
  if (s === "wikidata") return wikidata.search(q, page, opts);
  return tvmaze.search(q, opts);
}

export async function list(media: Media, kind: "popular" | "top_rated" | "trending", page = 1): Promise<Page<ContentItem>> {
  const s = source(media);
  if (s === "tmdb") return tmdb.list(media, kind, page);
  if (s === "wikidata") return wikidata.discover({ list: kind, page });
  return tvmaze.browse({ list: kind, page });
}

export async function discover(media: Media, f: Filters = {}): Promise<Page<ContentItem>> {
  const s = source(media);
  if (s === "tmdb") return tmdb.discover(media, f);
  const common = { genre: f.genre, year: f.year, language: f.language, sort: f.sort, list: f.list, page: f.page };
  if (s === "wikidata") return wikidata.discover(common);
  return tvmaze.browse(common);
}

export async function personWorks(media: Media, name: string): Promise<ContentItem[]> {
  const s = source(media);
  if (s === "wikidata") return wikidata.personWorks(name);
  if (s === "tvmaze") return tvmaze.personWorks(name);
  const person = (await tmdb.searchPeople(name))[0];
  return person ? tmdb.personWorks(person.id, media) : [];
}

/** Add keywords/creators to a list item when the source needs a details call (TMDB only). */
export async function enrich(item: ContentItem): Promise<ContentItem> {
  if (item.provider !== "tmdb") return item;
  return tmdb.enrich(item.kind === "tv" ? "tv" : "movie", item.providerId);
}

export async function genres(media: Media): Promise<{ id: number; name: string }[]> {
  const s = source(media);
  if (s === "tmdb") return tmdb.getGenres(media);
  return s === "wikidata" ? wikidata.movieGenres() : tvmaze.tvGenres();
}
