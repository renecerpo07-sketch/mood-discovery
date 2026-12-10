/** Visual Inspiration: curated collections and filters (names live in the "inspiration" dictionary). */
export const INSPIRATION_COLLECTIONS = [
  { id: "cinematic-nights", query: "cinematic night city lights", colors: ["#1e1b4b", "#f472b6"] },
  { id: "nostalgic-memories", query: "vintage film photography nostalgia", colors: ["#b45309", "#fde68a"] },
  { id: "minimalist-spaces", query: "minimalist interior architecture", colors: ["#e5e7eb", "#9ca3af"] },
  { id: "dreamy-landscapes", query: "dreamy landscape pastel mist", colors: ["#c4b5fd", "#fbcfe8"] },
  { id: "urban-solitude", query: "lonely person city street", colors: ["#334155", "#94a3b8"] },
  { id: "romantic-atmosphere", query: "romantic candle light atmosphere", colors: ["#9f1239", "#fda4af"] },
  { id: "vintage-aesthetics", query: "vintage aesthetic retro objects", colors: ["#78350f", "#d6c5a8"] },
  { id: "warm-afternoons", query: "golden hour warm afternoon light", colors: ["#ea580c", "#fcd34d"] },
  { id: "dark-academia", query: "old library books candle", colors: ["#292524", "#a16207"] },
  { id: "summer-nostalgia", query: "summer beach film photo", colors: ["#0ea5e9", "#fde047"] },
  { id: "rainy-days", query: "rain window city rainy day", colors: ["#1e3a5f", "#7dd3fc"] },
  { id: "abstract-photography", query: "abstract photography light texture", colors: ["#7c3aed", "#22d3ee"] },
] as const;

export type InspirationCollectionId = (typeof INSPIRATION_COLLECTIONS)[number]["id"];

/** Pexels colour filter values (also used as query words for Openverse). */
export const PHOTO_COLORS = [
  { id: "red", hex: "#ef4444" }, { id: "orange", hex: "#f97316" }, { id: "yellow", hex: "#facc15" },
  { id: "green", hex: "#22c55e" }, { id: "turquoise", hex: "#2dd4bf" }, { id: "blue", hex: "#3b82f6" },
  { id: "violet", hex: "#8b5cf6" }, { id: "pink", hex: "#ec4899" }, { id: "brown", hex: "#92400e" },
  { id: "black", hex: "#111113" }, { id: "gray", hex: "#9ca3af" }, { id: "white", hex: "#f5f5f5" },
] as const;

export const AESTHETICS = [
  { id: "film", query: "film photography grain" },
  { id: "minimal", query: "minimalist" },
  { id: "moody", query: "moody dark tones" },
  { id: "pastel", query: "pastel soft colors" },
  { id: "neon", query: "neon lights" },
  { id: "nature", query: "nature landscape" },
  { id: "portrait", query: "portrait natural light" },
  { id: "architecture", query: "architecture lines" },
] as const;

/** Cosmos has no public API: MOOD only links to its public search page. */
export function cosmosUrl(query: string) {
  return `https://www.cosmos.so/search/elements/${encodeURIComponent(query.trim().toLowerCase())}`;
}
