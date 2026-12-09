import { z } from "zod";

export const REF_REGEX = /^(deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary):(track|album|artist|movie|tv|book):[A-Za-z0-9_\-]{1,64}$/;

export const refSchema = z.string().regex(REF_REGEX, "Referencia de contenido no válida");
export const categorySchema = z.enum(["music", "movies", "series", "books"]);
export const moodSchema = z.enum(["nostalgic", "melancholic", "romantic", "joyful", "calm", "inspiring", "mysterious", "reflective", "adventurous", "motivated"]);

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Escribe algo para buscar").max(200),
  category: z.enum(["all", "music", "movies", "series", "books"]).default("all"),
  page: z.coerce.number().int().min(1).max(500).default(1),
  field: z.string().max(20).optional(),
  year: z.coerce.number().int().min(1800).max(2100).optional(),
  language: z.string().regex(/^[a-z]{2}$/).optional(),
  genre: z.string().max(60).optional(),
});

export const browseSchema = z.object({
  category: categorySchema,
  list: z.enum(["popular", "top_rated", "trending", "discover", "new"]).optional(),
  genre: z.string().regex(/^[0-9|,]{1,40}$|^[\w &\-]{1,40}$/).optional(),
  year: z.coerce.number().int().min(1800).max(2100).optional(),
  sort: z.enum(["popularity.desc", "vote_average.desc", "primary_release_date.desc", "first_air_date.desc"]).optional(),
  language: z.string().regex(/^[a-z]{2}$/).optional(),
  subject: z.string().max(60).optional(),
  field: z.enum(["track", "album", "artist"]).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

export const collectionSchema = z.object({
  name: z.string().trim().min(1, "Ponle un nombre").max(80, "Máximo 80 caracteres"),
  description: z.string().trim().max(400, "Máximo 400 caracteres").optional().or(z.literal("")),
});

export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Escribe un nombre").max(60),
  bio: z.string().trim().max(280).optional().or(z.literal("")),
});

export const credentialsSchema = z.object({
  email: z.string().trim().email("Correo no válido").max(200),
  password: z.string().min(8, "Mínimo 8 caracteres").max(72),
});

export const registerSchema = credentialsSchema.extend({
  display_name: z.string().trim().min(1, "Escribe tu nombre").max(60),
});

export const compareSchema = z.object({ a: refSchema, b: refSchema });
