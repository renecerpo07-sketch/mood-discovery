import "server-only";
import { fetchJson, memo, ProviderError } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page } from "@/types/content";

/**
 * Deezer public API — music catalog (no key, no account).
 * Docs: https://developers.deezer.com/api
 *
 *  - Public endpoints (search, track, album, artist, chart, genre, playlist) need no authentication.
 *  - Search results carry no genres: they come from the album (`genres`) or the genre list (`genre_id`).
 *  - `preview` is an official 30-second MP3 whose signed URL expires after ~15 min, so MOOD never
 *    stores it: the player asks /api/preview, which resolves a fresh one on demand.
 *  - Every item links to deezer.com; MOOD also offers a YouTube search link for the full song.
 */

const API = "https://api.deezer.com";
export const DEEZER_PAGE_SIZE = 20;

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}, ttl = 1800): Promise<T> {
  const u = new URL(API + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  return fetchJson<T>(u.toString(), {
    provider: "deezer",
    ttl,
    // Deezer localizes genre names from Accept-Language.
    headers: { "Accept-Language": "es" },
    // Responses contain short-lived signed preview URLs: keep them in the in-memory cache only.
    nextCache: false,
    check: deezerCheck,
  });
}

/** Deezer answers HTTP 200 with an error body. 800 = no data, 4 = quota exceeded. */
export function deezerCheck(json: unknown) {
  const err = (json as { error?: { message?: string; code?: number } } | null)?.error;
  if (!err) return;
  const code = err.code;
  throw new ProviderError(
    code === 800 ? "No encontrado" : code === 4 ? "Límite de solicitudes de Deezer alcanzado" : err.message ?? "Error de Deezer",
    "deezer",
    code === 800 ? 404 : code === 4 ? 429 : 502,
    code === 800 ? "not_found" : code === 4 ? "rate_limited" : "upstream",
  );
}

/* ---------- raw types ---------- */
interface RawArtistRef { id: number; name: string; picture_xl?: string; picture_big?: string }
interface RawAlbumRef { id: number; title: string; cover_xl?: string; cover_big?: string; release_date?: string }
export interface RawTrack {
  id: number;
  title: string;
  duration?: number;
  rank?: number;
  preview?: string;
  explicit_lyrics?: boolean;
  release_date?: string;
  bpm?: number;
  track_position?: number;
  link?: string;
  artist: RawArtistRef;
  album?: RawAlbumRef;
  contributors?: RawArtistRef[];
}
export interface RawAlbum {
  id: number;
  title: string;
  cover_xl?: string;
  cover_big?: string;
  genre_id?: number;
  genres?: { data: { id: number; name: string }[] };
  label?: string;
  nb_tracks?: number;
  release_date?: string;
  record_type?: string;
  link?: string;
  fans?: number;
  artist?: RawArtistRef;
  contributors?: RawArtistRef[];
  tracks?: { data: RawTrack[] };
}
export interface RawArtist { id: number; name: string; picture_xl?: string; picture_big?: string; nb_album?: number; nb_fan?: number; link?: string }
interface List<T> { data: T[]; total?: number; next?: string }

const yearOf = (d?: string) => (d && d !== "0000-00-00" ? Number(d.slice(0, 4)) || null : null);
const dateOf = (d?: string) => (d && d !== "0000-00-00" ? d : null);

/** Genre id → localized name (Deezer has ~25 top-level genres). */
export async function getGenres(): Promise<{ id: number; name: string }[]> {
  return memo("deezer:genres", 86400, async () => {
    const data = await get<List<{ id: number; name: string }>>("/genre", {}, 86400);
    return data.data.filter((g) => g.id !== 0);
  });
}

export function normalizeTrack(t: RawTrack, genres: string[] = []): ContentItem {
  const artists = t.contributors?.length ? t.contributors.map((c) => c.name) : [t.artist.name];
  return {
    ref: makeRef("deezer", "track", String(t.id)),
    provider: "deezer",
    kind: "track",
    category: "music",
    providerId: String(t.id),
    title: t.title,
    subtitle: artists.join(", "),
    image: t.album?.cover_xl ?? t.album?.cover_big ?? null,
    year: yearOf(t.release_date ?? t.album?.release_date),
    releaseDate: dateOf(t.release_date ?? t.album?.release_date),
    genres,
    keywords: [],
    creators: artists,
    externalUrl: t.link ?? `https://www.deezer.com/track/${t.id}`,
    meta: {
      album: t.album?.title,
      albumId: t.album?.id ? String(t.album.id) : null,
      artistId: String(t.artist.id),
      durationMs: t.duration ? t.duration * 1000 : null,
      hasPreview: t.preview ? 1 : null,
      bpm: t.bpm || null,
      explicit: t.explicit_lyrics ? "sí" : null,
    },
  };
}

export function normalizeAlbum(a: RawAlbum, genres: string[] = []): ContentItem {
  const names = a.genres?.data.map((g) => g.name) ?? genres;
  const artists = a.contributors?.length ? a.contributors.map((c) => c.name) : a.artist ? [a.artist.name] : [];
  return {
    ref: makeRef("deezer", "album", String(a.id)),
    provider: "deezer",
    kind: "album",
    category: "music",
    providerId: String(a.id),
    title: a.title,
    subtitle: artists.join(", ") || null,
    image: a.cover_xl ?? a.cover_big ?? null,
    year: yearOf(a.release_date),
    releaseDate: dateOf(a.release_date),
    genres: names,
    keywords: [],
    creators: artists,
    externalUrl: a.link ?? `https://www.deezer.com/album/${a.id}`,
    meta: {
      albumType: a.record_type ?? null,
      totalTracks: a.nb_tracks ?? null,
      label: a.label ?? null,
      artistId: a.artist ? String(a.artist.id) : null,
      genreId: a.genre_id ?? null,
    },
  };
}

export function normalizeArtist(a: RawArtist, genres: string[] = []): ContentItem {
  return {
    ref: makeRef("deezer", "artist", String(a.id)),
    provider: "deezer",
    kind: "artist",
    category: "music",
    providerId: String(a.id),
    title: a.name,
    subtitle: genres.slice(0, 2).join(" · ") || "Artista",
    image: a.picture_xl ?? a.picture_big ?? null,
    genres,
    keywords: [],
    creators: [a.name],
    externalUrl: a.link ?? `https://www.deezer.com/artist/${a.id}`,
    meta: { artistId: String(a.id), fans: a.nb_fan ?? null, albums: a.nb_album ?? null },
  };
}

export type DeezerType = "track" | "artist" | "album";

function toPage(list: List<RawTrack | RawAlbum | RawArtist>, type: DeezerType, page: number, genreNames = new Map<number, string>()): Page<ContentItem> {
  const items = list.data.filter(Boolean).map((raw) => {
    if (type === "track") return normalizeTrack(raw as RawTrack);
    if (type === "album") {
      const a = raw as RawAlbum;
      const g = a.genre_id ? genreNames.get(a.genre_id) : undefined;
      return normalizeAlbum(a, g ? [g] : []);
    }
    return normalizeArtist(raw as RawArtist);
  });
  const total = list.total ?? items.length;
  const totalPages = Math.max(1, Math.ceil(total / DEEZER_PAGE_SIZE));
  return { items, page, totalPages, totalResults: total, hasMore: Boolean(list.next) && page < totalPages };
}

async function genreMap() {
  try {
    return new Map((await getGenres()).map((g) => [g.id, g.name]));
  } catch {
    return new Map<number, string>();
  }
}

/** Search one entity type (supports Deezer's advanced syntax: artist:"…" album:"…" track:"…"). */
export async function search(query: string, type: DeezerType, page = 1): Promise<Page<ContentItem>> {
  const [list, genres] = await Promise.all([
    get<List<RawTrack | RawAlbum | RawArtist>>(`/search/${type}`, { q: query, index: (page - 1) * DEEZER_PAGE_SIZE, limit: DEEZER_PAGE_SIZE }, 900),
    type === "album" ? genreMap() : Promise.resolve(new Map<number, string>()),
  ]);
  return toPage(list, type, page, genres);
}

/** Charts, optionally for one genre (0 = all). Tracks from a genre chart get that genre. */
export async function chart(genreId: number, type: DeezerType, page = 1): Promise<Page<ContentItem>> {
  const [list, genres] = await Promise.all([
    get<List<RawTrack | RawAlbum | RawArtist>>(`/chart/${genreId}/${type}s`, { index: (page - 1) * DEEZER_PAGE_SIZE, limit: DEEZER_PAGE_SIZE }, 3600),
    genreMap(),
  ]);
  const res = toPage(list, type, page, genres);
  const g = genres.get(genreId);
  if (g) res.items = res.items.map((i) => (i.genres.length ? i : { ...i, genres: [g], subtitle: i.kind === "artist" ? g : i.subtitle }));
  return res;
}

export async function getAlbum(id: string) {
  const raw = await get<RawAlbum>(`/album/${id}`, {}, 21600);
  const item = normalizeAlbum(raw);
  const tracks = (raw.tracks?.data ?? []).map((t, i) => ({ id: String(t.id), name: t.title, durationMs: (t.duration ?? 0) * 1000, number: t.track_position ?? i + 1 }));
  return { item, tracks };
}

export async function getTrack(id: string, ttl = 21600) {
  const raw = await get<RawTrack>(`/track/${id}`, {}, ttl);
  // Genres live on the album.
  let genres: string[] = [];
  if (raw.album?.id) {
    try {
      const album = await get<RawAlbum>(`/album/${raw.album.id}`, {}, 21600);
      genres = album.genres?.data.map((g) => g.name) ?? [];
    } catch {
      /* genres are optional */
    }
  }
  return normalizeTrack(raw, genres);
}

/** Fresh signed preview URL (never cached: Deezer signs it for ~15 minutes). */
export async function previewUrl(trackId: string) {
  const raw = await get<RawTrack>(`/track/${trackId}`, {}, 0);
  if (!raw.preview) throw new ProviderError("Esta canción no tiene vista previa", "deezer", 404, "not_found");
  return raw.preview;
}

export async function getArtist(id: string) {
  const [raw, albums] = await Promise.all([get<RawArtist>(`/artist/${id}`, {}, 21600), artistAlbums(id).catch(() => [] as ContentItem[])]);
  // Artist genres = the genres of their releases (Deezer has no artist genres).
  const genres = [...new Set(albums.flatMap((a) => a.genres))].slice(0, 4);
  return { item: normalizeArtist(raw, genres), albums };
}

export async function artistAlbums(id: string) {
  const [list, genres] = await Promise.all([get<List<RawAlbum>>(`/artist/${id}/albums`, { limit: 12 }, 21600), genreMap()]);
  return list.data.map((a) => normalizeAlbum(a, a.genre_id && genres.get(a.genre_id) ? [genres.get(a.genre_id)!] : []));
}

export async function artistTop(id: string, limit = 10) {
  const list = await get<List<RawTrack>>(`/artist/${id}/top`, { limit }, 21600);
  return list.data.map((t) => normalizeTrack(t));
}

/** Deezer's own "similar artists" list for an artist. */
export async function relatedArtists(id: string, limit = 12) {
  const list = await get<List<RawArtist>>(`/artist/${id}/related`, { limit }, 21600);
  return list.data.map((a) => normalizeArtist(a));
}

/**
 * Tracks for a music style ("bossa nova", "lo-fi"…): Deezer has no per-track genres, so MOOD
 * uses the most complete public playlist for that style and tags its tracks with the style.
 */
async function styleTracks(style: string, limit: number, page: number): Promise<RawTrack[]> {
  return memo(`deezer:style:${style}:${page}:${limit}`, 21600, async () => {
    const found = await get<List<{ id: number; title: string; nb_tracks: number }>>("/search/playlist", { q: style, limit: 6 }, 21600);
    const best = [...found.data].filter((p) => p.nb_tracks >= 15).sort((a, b) => b.nb_tracks - a.nb_tracks)[0] ?? found.data[0];
    if (!best) return [];
    const tracks = await get<List<RawTrack>>(`/playlist/${best.id}/tracks`, { index: (page - 1) * limit, limit }, 21600);
    return tracks.data.filter((t) => t && t.id > 0 && t.artist);
  });
}

export async function tracksForStyle(style: string, limit = 20, page = 1): Promise<ContentItem[]> {
  return (await styleTracks(style, limit, page)).map((t) => normalizeTrack(t, [style]));
}

/** Artists that appear in the playlist for a style, tagged with that style. */
export async function artistsForStyle(style: string, limit = 30): Promise<ContentItem[]> {
  const seen = new Set<number>();
  return (await styleTracks(style, limit, 1))
    .filter((t) => !seen.has(t.artist.id) && Boolean(seen.add(t.artist.id)))
    .map((t) => normalizeArtist({ id: t.artist.id, name: t.artist.name, picture_xl: t.artist.picture_xl, picture_big: t.artist.picture_big }, [style]));
}

/** Search link for the full song on YouTube (no API key needed). */
export function youtubeSearchUrl(item: Pick<ContentItem, "title" | "subtitle" | "kind">) {
  const q = item.kind === "artist" ? item.title : `${item.title} ${item.subtitle ?? ""}`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
