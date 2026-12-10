import "server-only";
import { env } from "@/lib/env";
import { fetchJson, ProviderError } from "@/lib/api/http";

/**
 * Real photography for Visual Inspiration and mood imagery.
 *  - Pexels (official API, https://www.pexels.com/api/documentation/) when PEXELS_API_KEY is set.
 *  - Openverse (https://api.openverse.org, Creative Commons images, no key) otherwise.
 * Both are credited on every card. These photos are never used as posters, covers or artist portraits.
 */
export type PhotoProvider = "pexels" | "openverse";

export interface Photo {
  id: string;
  provider: PhotoProvider;
  src: string; // large image
  thumb: string; // grid image
  width: number | null;
  height: number | null;
  alt: string;
  photographer: string | null;
  photographerUrl: string | null;
  pageUrl: string | null;
  license: string | null; // "Pexels License" or "CC BY 2.0" …
  licenseUrl: string | null;
  avgColor: string | null;
  video?: { url: string; poster: string; duration: number | null } | null;
}

export interface PhotoPage { items: Photo[]; page: number; hasMore: boolean; provider: PhotoProvider }

export const PEXELS_COLORS = ["red", "orange", "yellow", "green", "turquoise", "blue", "violet", "pink", "brown", "black", "gray", "white"] as const;
export type PhotoColor = (typeof PEXELS_COLORS)[number];

const https = (u?: string | null) => (u && u.startsWith("https://") ? u : null);

/* ---------- Pexels ---------- */

interface PexelsPhoto {
  id: number; width: number; height: number; url: string; alt: string | null; avg_color: string | null;
  photographer: string; photographer_url: string;
  src: { large2x: string; large: string; medium: string; portrait: string };
}
interface PexelsVideo {
  id: number; width: number; height: number; url: string; image: string; duration: number;
  user: { name: string; url: string };
  video_files: { link: string; quality: string | null; width: number | null; file_type: string }[];
}

async function pexels<T>(path: string, params: Record<string, string | number | undefined>) {
  const u = new URL(`https://api.pexels.com${path}`);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  return fetchJson<T>(u.toString(), { provider: "pexels", headers: { Authorization: env.pexelsKey }, ttl: 3600 });
}

async function pexelsPhotos(q: string, o: { page: number; perPage: number; color?: PhotoColor; orientation?: string }): Promise<PhotoPage> {
  const d = await pexels<{ photos: PexelsPhoto[]; page: number; next_page?: string }>("/v1/search", {
    query: q, page: o.page, per_page: o.perPage, color: o.color, orientation: o.orientation,
  });
  return {
    provider: "pexels",
    page: d.page,
    hasMore: Boolean(d.next_page),
    items: d.photos.map((p) => ({
      id: String(p.id), provider: "pexels", src: p.src.large2x, thumb: p.src.large, width: p.width, height: p.height,
      alt: p.alt ?? "", photographer: p.photographer, photographerUrl: https(p.photographer_url), pageUrl: https(p.url),
      license: "Pexels License", licenseUrl: "https://www.pexels.com/license/", avgColor: p.avg_color,
    })),
  };
}

async function pexelsVideos(q: string, o: { page: number; perPage: number; orientation?: string }): Promise<PhotoPage> {
  const d = await pexels<{ videos: PexelsVideo[]; page: number; next_page?: string }>("/videos/search", { query: q, page: o.page, per_page: o.perPage, orientation: o.orientation });
  return {
    provider: "pexels",
    page: d.page,
    hasMore: Boolean(d.next_page),
    items: d.videos.flatMap((v) => {
      const file = v.video_files.filter((f) => f.file_type === "video/mp4" && (f.width ?? 0) <= 1280).sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0];
      if (!file) return [];
      return [{
        id: `v${v.id}`, provider: "pexels" as const, src: v.image, thumb: v.image, width: v.width, height: v.height, alt: "",
        photographer: v.user.name, photographerUrl: https(v.user.url), pageUrl: https(v.url),
        license: "Pexels License", licenseUrl: "https://www.pexels.com/license/", avgColor: null,
        video: { url: file.link, poster: v.image, duration: v.duration },
      }];
    }),
  };
}

/* ---------- Openverse ---------- */

interface OvImage {
  id: string; title: string | null; url: string; thumbnail: string | null; foreign_landing_url: string | null;
  creator: string | null; creator_url: string | null; license: string; license_version: string | null; license_url: string | null;
  width: number | null; height: number | null;
}

async function openverse(q: string, o: { page: number; perPage: number; color?: PhotoColor }): Promise<PhotoPage> {
  const u = new URL("https://api.openverse.org/v1/images/");
  // Openverse has no colour filter: the colour becomes part of the query.
  u.searchParams.set("q", o.color ? `${q} ${o.color}` : q);
  u.searchParams.set("page", String(o.page));
  u.searchParams.set("page_size", String(Math.min(o.perPage, 20))); // anonymous limit
  u.searchParams.set("category", "photograph");
  u.searchParams.set("mature", "false");
  const d = await fetchJson<{ results: OvImage[]; page_count: number; page: number }>(u.toString(), { provider: "openverse", ttl: 3600 });
  return {
    provider: "openverse",
    page: d.page,
    hasMore: d.page < Math.min(d.page_count, 10),
    items: d.results.flatMap((r) => {
      const src = https(r.url);
      if (!src) return [];
      const thumb = `https://api.openverse.org/v1/images/${r.id}/thumb/`;
      const lic = r.license === "cc0" || r.license === "pdm" ? r.license.toUpperCase() : `CC ${r.license.toUpperCase()}${r.license_version ? ` ${r.license_version}` : ""}`;
      return [{
        id: r.id, provider: "openverse" as const, src, thumb, width: r.width, height: r.height, alt: r.title ?? "",
        photographer: r.creator, photographerUrl: https(r.creator_url), pageUrl: https(r.foreign_landing_url),
        license: lic, licenseUrl: https(r.license_url), avgColor: null,
      }];
    }),
  };
}

/* ---------- public ---------- */

export function photosProvider(): PhotoProvider {
  return env.pexelsKey ? "pexels" : "openverse";
}

export async function searchPhotos(q: string, o: { page?: number; perPage?: number; color?: PhotoColor; orientation?: "landscape" | "portrait" | "square"; media?: "photo" | "video" } = {}): Promise<PhotoPage> {
  const page = o.page ?? 1;
  const perPage = o.perPage ?? 24;
  if (!q.trim()) throw new ProviderError("empty query", "photos", 400, "not_found");
  if (o.media === "video") {
    if (!env.pexelsKey) throw new ProviderError("Pexels no está configurado (PEXELS_API_KEY)", "pexels", undefined, "not_configured");
    return pexelsVideos(q, { page, perPage, orientation: o.orientation });
  }
  if (env.pexelsKey) {
    try {
      return await pexelsPhotos(q, { page, perPage, color: o.color, orientation: o.orientation });
    } catch (e) {
      // Rate limit or outage: fall back to Openverse rather than showing nothing.
      if (!(e instanceof ProviderError) || e.code === "not_configured") throw e;
    }
  }
  return openverse(q, { page, perPage, color: o.color });
}
