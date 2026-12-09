import type { ContentItem } from "@/types/content";

/** Client-safe helpers for outbound links (no provider SDKs, no secrets). */
export const LINK_LABEL: Record<ContentItem["provider"], string> = {
  tmdb: "Ver en TMDB",
  deezer: "Escuchar en Deezer",
  tvmaze: "Ver en TVmaze",
  wikidata: "Leer en Wikipedia",
  gbooks: "Ver en Google Books",
  openlibrary: "Ver en Open Library",
};

export function youtubeUrl(item: Pick<ContentItem, "title" | "subtitle" | "kind" | "category">) {
  const base = item.kind === "artist" ? item.title : `${item.title} ${item.subtitle ?? ""}`.trim();
  const q = item.category === "movies" || item.category === "series" ? `${base} trailer` : base;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

export const KIND_LABEL: Record<ContentItem["kind"], string> = {
  track: "Canción", album: "Álbum", artist: "Artista", movie: "Película", tv: "Serie", book: "Libro",
};
