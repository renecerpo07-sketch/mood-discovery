import "server-only";

/** Server-side configuration. Secrets never leave the server. */
export const env = {
  tmdbToken: process.env.TMDB_API_READ_TOKEN ?? "",
  tmdbKey: process.env.TMDB_API_KEY ?? "",
  spotifyClientId: process.env.SPOTIFY_CLIENT_ID ?? "",
  spotifyClientSecret: process.env.SPOTIFY_CLIENT_SECRET ?? "",
  googleBooksKey: process.env.GOOGLE_BOOKS_API_KEY ?? "",
  aiKey: process.env.ANTHROPIC_API_KEY ?? "",
  aiModel: process.env.AI_MODEL ?? "claude-haiku-5-5",
  defaultLanguage: process.env.DEFAULT_CONTENT_LANGUAGE ?? "es-ES",
};

export const providerStatus = () => ({
  tmdb: Boolean(env.tmdbToken || env.tmdbKey),
  spotify: Boolean(env.spotifyClientId && env.spotifyClientSecret),
  // Google Books works without a key (lower quota); Open Library needs none.
  books: true,
  ai: Boolean(env.aiKey),
});
