import type { Theme } from "./taxonomy";

export type MoodId =
  | "happy" | "nostalgic" | "romantic" | "melancholic" | "relaxed"
  | "motivated" | "mysterious" | "dreamy" | "adventurous" | "reflective";

export interface Mood {
  id: MoodId;
  label: string;
  line: string;
  themes: Theme[];
  movieGenres: string; // TMDB movie genre ids (pipe = OR)
  tvGenres: string;
  music: string[]; // music styles (Deezer playlist search)
  bookSubjects: string[];
  /** English name, used as the display title in the Mood Explorer. */
  en: string;
  /** Visual identity: two gradient stops. */
  colors: [string, string];
  /** 1 (still) … 5 (intense). */
  energy: number;
}

export const MOODS: Mood[] = [
  { id: "happy", label: "Feliz", line: "Luz, ritmo y ganas de sonreír.", themes: ["joy", "comedy", "music"], movieGenres: "35|10402", tvGenres: "35", music: ["latin pop", "disco", "funk"], bookSubjects: ["humor", "feel-good"], en: "Happy", colors: ["#FDE68A", "#F0ABFC"], energy: 4 },
  { id: "nostalgic", label: "Nostálgico", line: "Volver a lugares que solo existen en la memoria.", themes: ["nostalgia", "history", "coming-of-age"], movieGenres: "36|10751|18", tvGenres: "18|10751", music: ["city pop", "soul", "new wave"], bookSubjects: ["memoir", "historical fiction"], en: "Nostalgic", colors: ["#F59E0B", "#A78BFA"], energy: 2 },
  { id: "romantic", label: "Romántico", line: "Historias y canciones con el corazón a la vista.", themes: ["romance", "drama"], movieGenres: "10749", tvGenres: "18|35", music: ["bolero", "soul", "r&b"], bookSubjects: ["romance", "love stories"], en: "Romantic", colors: ["#F0ABFC", "#FB7185"], energy: 2 },
  { id: "melancholic", label: "Melancólico", line: "Para los días grises que piden algo honesto.", themes: ["melancholy", "drama", "poetry"], movieGenres: "18", tvGenres: "18", music: ["indie folk", "sadcore", "slowcore"], bookSubjects: ["grief", "poetry"], en: "Melancholic", colors: ["#60A5FA", "#4338CA"], energy: 1 },
  { id: "relaxed", label: "Relajado", line: "Bajar el volumen del mundo.", themes: ["calm", "nature", "spirituality"], movieGenres: "99|16", tvGenres: "99", music: ["ambient", "lo-fi", "bossa nova"], bookSubjects: ["mindfulness", "nature"], en: "Relaxed", colors: ["#5EEAD4", "#818CF8"], energy: 1 },
  { id: "motivated", label: "Motivado", line: "Energía para ir a por todo.", themes: ["energy", "inspiration", "action"], movieGenres: "28|18", tvGenres: "10759", music: ["rock", "hip hop", "dance"], bookSubjects: ["self-help", "sports"], en: "Motivated", colors: ["#F43F5E", "#A78BFA"], energy: 5 },
  { id: "mysterious", label: "Misterioso", line: "Preguntas sin respuesta y sombras largas.", themes: ["mystery", "thriller", "dark"], movieGenres: "9648|53", tvGenres: "9648|80", music: ["trip hop", "darkwave"], bookSubjects: ["mystery", "thriller"], en: "Mysterious", colors: ["#6366F1", "#312E81"], energy: 3 },
  { id: "dreamy", label: "Soñador", line: "Imágenes suaves, mundos imposibles y música que flota.", themes: ["dreamy", "fantasy", "inspiration"], movieGenres: "14|16|10749", tvGenres: "10765|16", music: ["dream pop", "shoegaze", "ambient"], bookSubjects: ["magical realism", "fantasy"], en: "Dreamy", colors: ["#C4B5FD", "#67E8F9"], energy: 2 },
  { id: "adventurous", label: "Aventurero", line: "Mapas abiertos y horizontes lejanos.", themes: ["adventure", "travel", "fantasy"], movieGenres: "12|14", tvGenres: "10759|10765", music: ["soundtrack", "folk rock"], bookSubjects: ["adventure", "travel"], en: "Adventurous", colors: ["#FB923C", "#34D399"], energy: 5 },
  { id: "reflective", label: "Reflexivo", line: "Ideas que se quedan contigo después del final.", themes: ["philosophy", "psychology", "drama"], movieGenres: "18|878", tvGenres: "18|10765", music: ["post-rock", "neoclassical"], bookSubjects: ["philosophy", "psychology"], en: "Reflective", colors: ["#CBD5E1", "#A78BFA"], energy: 2 },
];

export const MOOD_BY_ID = Object.fromEntries(MOODS.map((m) => [m.id, m])) as Record<MoodId, Mood>;

export function isMoodId(v: string): v is MoodId {
  return v in MOOD_BY_ID;
}
