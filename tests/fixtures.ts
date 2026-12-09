// Test-only fixtures. Shapes mirror normalized provider output; never used by the app at runtime.
import type { ContentItem } from "@/types/content";

export function item(partial: Partial<ContentItem> & Pick<ContentItem, "ref" | "title">): ContentItem {
  const [provider, kind, id] = partial.ref.split(":");
  const category = kind === "movie" ? "movies" : kind === "tv" ? "series" : kind === "book" ? "books" : "music";
  return {
    provider: provider as ContentItem["provider"],
    kind: kind as ContentItem["kind"],
    category,
    providerId: id,
    genres: [],
    keywords: [],
    creators: [],
    ...partial,
  } as ContentItem;
}

export const seedMovie = item({
  ref: "tmdb:movie:1",
  title: "Seed",
  genres: ["Misterio", "Drama", "Suspense"],
  keywords: ["memory", "psychological thriller", "small town"],
  creators: ["Director A"],
  year: 2001,
  language: "en",
});

export const closeMovie = item({
  ref: "tmdb:movie:2",
  title: "Close",
  genres: ["Misterio", "Drama"],
  keywords: ["memory", "small town"],
  creators: ["Director A"],
  year: 2004,
  language: "en",
});

export const farMovie = item({
  ref: "tmdb:movie:3",
  title: "Far",
  genres: ["Comedia", "Familia"],
  keywords: ["holiday"],
  creators: ["Director Z"],
  year: 1985,
  language: "fr",
});

export const mysteryBook = item({
  ref: "gbooks:book:b1",
  title: "Book",
  genres: ["Fiction", "Mystery & Detective"],
  keywords: ["memory"],
  creators: ["Author"],
  year: 2003,
  language: "en",
});

export const sadAlbum = item({
  ref: "spotify:album:a1",
  title: "Album",
  genres: ["indie folk", "slowcore"],
  creators: ["Band"],
  year: 2012,
});
