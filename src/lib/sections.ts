/** Each area of MOOD has its own accent colour (see globals.css [data-section]). */
export type Section = "home" | "music" | "movies" | "series" | "books" | "mood" | "radar" | "collection" | "profile" | "inspiration";

const RULES: [string, Section][] = [
  ["/music", "music"],
  ["/playlists", "music"],
  ["/movies", "movies"],
  ["/cinema", "movies"],
  ["/series", "series"],
  ["/books", "books"],
  ["/bookshelf", "books"],
  ["/mood", "mood"],
  ["/radar", "radar"],
  ["/universe", "collection"],
  ["/profile", "profile"],
  ["/settings", "profile"],
  ["/inspiration", "inspiration"],
];

export function sectionFor(pathname: string): Section {
  for (const [prefix, s] of RULES) if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return s;
  return "home";
}
