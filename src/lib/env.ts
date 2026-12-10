import "server-only";

/** Server-side configuration. Secrets never leave the server. */
export const env = {
  tmdbToken: process.env.TMDB_API_READ_TOKEN ?? "",
  tmdbKey: process.env.TMDB_API_KEY ?? "",
  googleBooksKey: process.env.GOOGLE_BOOKS_API_KEY ?? "",
  aiKey: process.env.ANTHROPIC_API_KEY ?? "",
  pexelsKey: process.env.PEXELS_API_KEY ?? "",
  aiModel: process.env.AI_MODEL ?? "claude-haiku-5-5",
  defaultLanguage: process.env.DEFAULT_CONTENT_LANGUAGE ?? "es-ES",
};

export const providerStatus = () => ({
  // Movies & series always work: TMDB when configured, otherwise Wikidata (movies) + TVmaze (series).
  tmdb: Boolean(env.tmdbToken || env.tmdbKey),
  movies: true,
  series: true,
  // Music: Deezer public API, no key.
  music: true,
  // Google Books works without a key (lower quota); Open Library needs none.
  books: true,
  ai: Boolean(env.aiKey),
  // Visual inspiration: Pexels when PEXELS_API_KEY is set; Openverse (CC-licensed, no key) otherwise.
  pexels: Boolean(env.pexelsKey),
  photos: true,
});

/** Optional: Supabase secret (service) key, server-only. Enables the shared semantic catalog cache. */
export const supabaseSecretKey = () => process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
