import type { Theme } from "./taxonomy";

export type MoodId =
  | "nostalgic" | "melancholic" | "romantic" | "joyful" | "calm"
  | "inspiring" | "mysterious" | "reflective" | "adventurous" | "motivated";

export interface Mood {
  id: MoodId;
  label: string;
  line: string;
  themes: Theme[];
  movieGenres: string; // TMDB movie genre ids (pipe = OR)
  tvGenres: string;
  music: string[]; // music styles (Deezer playlist search)
  bookSubjects: string[];
}

export const MOODS: Mood[] = [
  { id: "nostalgic", label: "Nostálgico", line: "Volver a lugares que solo existen en la memoria.", themes: ["nostalgia", "history", "coming-of-age"], movieGenres: "36|10751|18", tvGenres: "18|10751", music: ["city pop", "soul", "new wave"], bookSubjects: ["memoir", "historical fiction"] },
  { id: "melancholic", label: "Melancólico", line: "Para los días grises que piden algo honesto.", themes: ["melancholy", "drama", "poetry"], movieGenres: "18", tvGenres: "18", music: ["indie folk", "sadcore", "slowcore"], bookSubjects: ["grief", "poetry"] },
  { id: "romantic", label: "Romántico", line: "Historias y canciones con el corazón a la vista.", themes: ["romance", "drama"], movieGenres: "10749", tvGenres: "18|35", music: ["bolero", "soul", "r&b"], bookSubjects: ["romance", "love stories"] },
  { id: "joyful", label: "Alegre", line: "Luz, ritmo y ganas de sonreír.", themes: ["joy", "comedy", "music"], movieGenres: "35|10402", tvGenres: "35", music: ["latin pop", "disco", "funk"], bookSubjects: ["humor", "feel-good"] },
  { id: "calm", label: "Tranquilo", line: "Bajar el volumen del mundo.", themes: ["calm", "nature", "spirituality"], movieGenres: "99|16", tvGenres: "99", music: ["ambient", "lo-fi", "bossa nova"], bookSubjects: ["mindfulness", "nature"] },
  { id: "inspiring", label: "Inspirador", line: "Algo que te recuerde por qué empezaste.", themes: ["inspiration", "biography", "self-help"], movieGenres: "18|36", tvGenres: "99|18", music: ["soundtrack", "indie pop"], bookSubjects: ["biography", "inspirational"] },
  { id: "mysterious", label: "Misterioso", line: "Preguntas sin respuesta y sombras largas.", themes: ["mystery", "thriller", "dark"], movieGenres: "9648|53", tvGenres: "9648|80", music: ["trip hop", "darkwave"], bookSubjects: ["mystery", "thriller"] },
  { id: "reflective", label: "Reflexivo", line: "Ideas que se quedan contigo después del final.", themes: ["philosophy", "psychology", "drama"], movieGenres: "18|878", tvGenres: "18|10765", music: ["post-rock", "neoclassical"], bookSubjects: ["philosophy", "psychology"] },
  { id: "adventurous", label: "Aventurero", line: "Mapas abiertos y horizontes lejanos.", themes: ["adventure", "travel", "fantasy"], movieGenres: "12|14", tvGenres: "10759|10765", music: ["soundtrack", "folk rock"], bookSubjects: ["adventure", "travel"] },
  { id: "motivated", label: "Motivado", line: "Energía para ir a por todo.", themes: ["energy", "inspiration", "action"], movieGenres: "28|18", tvGenres: "10759", music: ["rock", "hip hop", "dance"], bookSubjects: ["self-help", "sports"] },
];

export const MOOD_BY_ID = Object.fromEntries(MOODS.map((m) => [m.id, m])) as Record<MoodId, Mood>;

export function isMoodId(v: string): v is MoodId {
  return v in MOOD_BY_ID;
}
