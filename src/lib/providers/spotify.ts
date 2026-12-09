import "server-only";
import { env } from "@/lib/env";
import { fetchJson, ProviderError } from "@/lib/api/http";
import { makeRef, type ContentItem, type Page } from "@/types/content";

/**
 * Spotify Web API — catalog metadata only (Client Credentials flow).
 *
 * Constraints verified against Spotify's February 2026 Development Mode changes:
 *  - GET /search is available but `limit` is capped at 10 per request.
 *  - Single lookups (GET /tracks/{id}, /albums/{id}, /artists/{id}) remain available.
 *  - Batch lookups, artist top tracks, new releases, /recommendations and
 *    /artists/{id}/related-artists are NOT relied on: MOOD derives "related"
 *    and "similar" content with its own metadata-based engine.
 *  - `popularity`, `followers` and album `label` fields may be absent.
 *  - MOOD does not stream audio; it links to the official Spotify page.
 *  - Spotify content is never used to train any model.
 */

const API = "https://api.spotify.com/v1";
export const SPOTIFY_PAGE_SIZE = 10;

let token: { value: string; expires: number } | null = null;

async function getToken() {
  if (!env.spotifyClientId || !env.spotifyClientSecret) {
    throw new ProviderError("Spotify no está configurado (SPOTIFY_CLIENT_ID / SECRET)", "spotify", undefined, "not_configured");
  }
  if (token && token.expires > Date.now() + 30_000) return token.value;
  const basic = Buffer.from(`${env.spotifyClientId}:${env.spotifyClientSecret}`).toString("base64");
  const data = await fetchJson<{ access_token: string; expires_in: number }>("https://accounts.spotify.com/api/token", {
    provider: "spotify",
    method: "POST",
    ttl: 0,
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  token = { value: data.access_token, expires: Date.now() + data.expires_in * 1000 };
  return token.value;
}

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}, ttl = 1800) {
  const u = new URL(API + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  const t = await getToken();
  return fetchJson<T>(u.toString(), { provider: "spotify", ttl, headers: { Authorization: `Bearer ${t}` } });
}

/* ---------- raw types ---------- */
interface Img { url: string; width?: number; height?: number }
interface RawArtist { id: string; name: string; genres?: string[]; images?: Img[]; external_urls?: { spotify?: string }; popularity?: number }
interface RawAlbum {
  id: string;
  name: string;
  album_type?: string;
  release_date?: string;
  total_tracks?: number;
  images?: Img[];
  artists: { id: string; name: string }[];
  genres?: string[];
  external_urls?: { spotify?: string };
  tracks?: { items: { id: string; name: string; duration_ms: number; track_number: number }[] };
}
interface RawTrack {
  id: string;
  name: string;
  duration_ms?: number;
  explicit?: boolean;
  artists: { id: string; name: string }[];
  album: RawAlbum;
  external_urls?: { spotify?: string };
}
interface Paged<T> { items: T[]; total: number; offset: number; limit: number; next: string | null }

const yearOf = (d?: string) => (d ? Number(d.slice(0, 4)) || null : null);
const bestImage = (imgs?: Img[]) => imgs?.[0]?.url ?? null;

export function normalizeTrack(t: RawTrack): ContentItem {
  return {
    ref: makeRef("spotify", "track", t.id),
    provider: "spotify",
    kind: "track",
    category: "music",
    providerId: t.id,
    title: t.name,
    subtitle: t.artists.map((a) => a.name).join(", "),
    image: bestImage(t.album?.images),
    year: yearOf(t.album?.release_date),
    releaseDate: t.album?.release_date ?? null,
    genres: [],
    keywords: [],
    creators: t.artists.map((a) => a.name),
    externalUrl: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
    meta: {
      album: t.album?.name,
      albumId: t.album?.id,
      artistId: t.artists[0]?.id,
      durationMs: t.duration_ms ?? null,
      explicit: t.explicit ? "sí" : null,
    },
  };
}

export function normalizeAlbum(a: RawAlbum): ContentItem {
  return {
    ref: makeRef("spotify", "album", a.id),
    provider: "spotify",
    kind: "album",
    category: "music",
    providerId: a.id,
    title: a.name,
    subtitle: a.artists.map((x) => x.name).join(", "),
    image: bestImage(a.images),
    year: yearOf(a.release_date),
    releaseDate: a.release_date ?? null,
    genres: a.genres ?? [],
    keywords: [],
    creators: a.artists.map((x) => x.name),
    externalUrl: a.external_urls?.spotify ?? `https://open.spotify.com/album/${a.id}`,
    meta: { albumType: a.album_type, totalTracks: a.total_tracks ?? null, artistId: a.artists[0]?.id },
  };
}

export function normalizeArtist(a: RawArtist): ContentItem {
  return {
    ref: makeRef("spotify", "artist", a.id),
    provider: "spotify",
    kind: "artist",
    category: "music",
    providerId: a.id,
    title: a.name,
    subtitle: a.genres?.slice(0, 2).join(" · ") || "Artista",
    image: bestImage(a.images),
    genres: a.genres ?? [],
    keywords: [],
    creators: [a.name],
    externalUrl: a.external_urls?.spotify ?? `https://open.spotify.com/artist/${a.id}`,
    meta: { artistId: a.id },
  };
}

export type SpotifySearchType = "track" | "artist" | "album";

/** Search one entity type. Page size is fixed at 10 (Spotify Development Mode limit). */
export async function search(query: string, type: SpotifySearchType, page = 1, market = "ES"): Promise<Page<ContentItem>> {
  const offset = (page - 1) * SPOTIFY_PAGE_SIZE;
  const data = await get<{ tracks?: Paged<RawTrack>; artists?: Paged<RawArtist>; albums?: Paged<RawAlbum> }>("/search", {
    q: query,
    type,
    limit: SPOTIFY_PAGE_SIZE,
    offset,
    market,
  }, 900);
  const bucket = data[`${type}s` as const] as Paged<RawTrack | RawArtist | RawAlbum> | undefined;
  const raw = (bucket?.items ?? []).filter(Boolean);
  const items =
    type === "track"
      ? (raw as RawTrack[]).map(normalizeTrack)
      : type === "artist"
        ? (raw as RawArtist[]).map(normalizeArtist)
        : (raw as RawAlbum[]).map(normalizeAlbum);
  // Spotify's offset is capped at 1000.
  const total = Math.min(bucket?.total ?? 0, 1000);
  const totalPages = Math.ceil(total / SPOTIFY_PAGE_SIZE);
  return { items, page, totalPages, totalResults: total, hasMore: Boolean(bucket?.next) && page < totalPages };
}

export async function getArtist(id: string) {
  return normalizeArtist(await get<RawArtist>(`/artists/${id}`, {}, 21600));
}

export async function getAlbum(id: string, market = "ES") {
  const raw = await get<RawAlbum>(`/albums/${id}`, { market }, 21600);
  const item = normalizeAlbum(raw);
  const tracks = (raw.tracks?.items ?? []).map((t) => ({ id: t.id, name: t.name, durationMs: t.duration_ms, number: t.track_number }));
  return { item, tracks };
}

export async function getTrack(id: string, market = "ES") {
  return normalizeTrack(await get<RawTrack>(`/tracks/${id}`, { market }, 21600));
}

/** Albums of an artist (single endpoint, still available in Development Mode). */
export async function artistAlbums(id: string) {
  const data = await get<Paged<RawAlbum>>(`/artists/${id}/albums`, { include_groups: "album,single", limit: 10 }, 21600);
  return data.items.map(normalizeAlbum);
}

/**
 * Attach genres to tracks/albums from their primary artist (Spotify exposes genres on artists).
 * Uses single artist lookups (batch endpoint is not available in Development Mode).
 */
export async function withArtistGenres(item: ContentItem): Promise<ContentItem> {
  const artistId = item.meta?.artistId as string | undefined;
  if (!artistId || item.kind === "artist" || item.genres.length) return item;
  try {
    const artist = await getArtist(artistId);
    return { ...item, genres: artist.genres, meta: { ...item.meta, artistImage: artist.image } };
  } catch {
    return item;
  }
}
