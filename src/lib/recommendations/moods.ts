import type { Theme } from "./taxonomy";

/**
 * Moods. Names and descriptions live in the dictionaries (moods.<id>.name / .line / .about),
 * so every language gets its own wording. "relaxed" is shown as Calm: ids are stable because
 * they are stored in the database.
 */
export type MoodId =
  | "happy" | "nostalgic" | "melancholic" | "romantic" | "relaxed" | "anxious" | "motivated" | "lonely"
  | "dreamy" | "mysterious" | "creative" | "reflective" | "energetic" | "hopeful" | "adventurous";

export interface Mood {
  id: MoodId;
  themes: Theme[];
  movieGenres: string; // TMDB movie genre ids (pipe = OR)
  tvGenres: string;
  music: string[]; // music styles (Deezer playlist search)
  bookSubjects: string[];
  /** Visual identity: two gradient stops. */
  colors: [string, string];
  /** 1 (still) … 5 (intense). */
  energy: number;
  /** English photo query for the mood's real photography (Pexels / Openverse). */
  photo: string;
}

export const MOODS: Mood[] = [
  { id: "happy", themes: ["joy", "comedy", "music"], movieGenres: "35|10402", tvGenres: "35", music: ["latin pop", "disco", "funk"], bookSubjects: ["humor", "feel-good"], colors: ["#FDE68A", "#F0ABFC"], energy: 4, photo: "sunlight joy colorful" },
  { id: "nostalgic", themes: ["nostalgia", "history", "coming-of-age"], movieGenres: "36|10751|18", tvGenres: "18|10751", music: ["city pop", "soul", "new wave"], bookSubjects: ["memoir", "historical fiction"], colors: ["#F59E0B", "#A78BFA"], energy: 2, photo: "vintage film photography memories" },
  { id: "melancholic", themes: ["melancholy", "drama", "poetry"], movieGenres: "18", tvGenres: "18", music: ["indie folk", "sadcore", "slowcore"], bookSubjects: ["grief", "poetry"], colors: ["#60A5FA", "#4338CA"], energy: 1, photo: "rain window blue mood" },
  { id: "romantic", themes: ["romance", "drama"], movieGenres: "10749", tvGenres: "18|35", music: ["bolero", "soul", "r&b"], bookSubjects: ["romance", "love stories"], colors: ["#F0ABFC", "#FB7185"], energy: 2, photo: "romantic warm light" },
  { id: "relaxed", themes: ["calm", "nature", "spirituality"], movieGenres: "99|16", tvGenres: "99", music: ["ambient", "lo-fi", "bossa nova"], bookSubjects: ["mindfulness", "nature"], colors: ["#5EEAD4", "#818CF8"], energy: 1, photo: "calm lake morning mist" },
  { id: "anxious", themes: ["calm", "psychology", "nature"], movieGenres: "16|10751|35", tvGenres: "16|35", music: ["ambient", "lo-fi", "classical"], bookSubjects: ["mindfulness", "psychology"], colors: ["#93C5FD", "#C4B5FD"], energy: 2, photo: "soft quiet room morning light" },
  { id: "motivated", themes: ["energy", "inspiration", "action"], movieGenres: "28|18", tvGenres: "10759", music: ["rock", "hip hop", "dance"], bookSubjects: ["self-help", "sports"], colors: ["#F43F5E", "#A78BFA"], energy: 5, photo: "sunrise mountain run" },
  { id: "lonely", themes: ["melancholy", "urban", "coming-of-age"], movieGenres: "18|10749", tvGenres: "18", music: ["indie folk", "bedroom pop", "sadcore"], bookSubjects: ["loneliness", "literary fiction"], colors: ["#64748B", "#818CF8"], energy: 1, photo: "empty street night solitude" },
  { id: "dreamy", themes: ["dreamy", "fantasy", "inspiration"], movieGenres: "14|16|10749", tvGenres: "10765|16", music: ["dream pop", "shoegaze", "ambient"], bookSubjects: ["magical realism", "fantasy"], colors: ["#C4B5FD", "#67E8F9"], energy: 2, photo: "pastel clouds dreamy" },
  { id: "mysterious", themes: ["mystery", "thriller", "dark"], movieGenres: "9648|53", tvGenres: "9648|80", music: ["trip hop", "darkwave"], bookSubjects: ["mystery", "thriller"], colors: ["#6366F1", "#312E81"], energy: 3, photo: "foggy forest night" },
  { id: "creative", themes: ["inspiration", "biography", "dreamy"], movieGenres: "99|10402|14", tvGenres: "99", music: ["jazz", "experimental", "neoclassical"], bookSubjects: ["creativity", "art"], colors: ["#FBBF24", "#F472B6"], energy: 3, photo: "artist studio paint" },
  { id: "reflective", themes: ["philosophy", "psychology", "drama"], movieGenres: "18|878", tvGenres: "18|10765", music: ["post-rock", "neoclassical"], bookSubjects: ["philosophy", "psychology"], colors: ["#CBD5E1", "#A78BFA"], energy: 2, photo: "reading by window" },
  { id: "energetic", themes: ["energy", "action", "adventure"], movieGenres: "28|12", tvGenres: "10759", music: ["dance", "electronic", "pop punk"], bookSubjects: ["sports", "adventure"], colors: ["#F97316", "#FACC15"], energy: 5, photo: "concert crowd neon" },
  { id: "hopeful", themes: ["inspiration", "joy", "coming-of-age"], movieGenres: "18|10751", tvGenres: "18|10751", music: ["indie pop", "gospel", "folk"], bookSubjects: ["inspirational", "hope"], colors: ["#6EE7B7", "#FDE68A"], energy: 3, photo: "sunrise field hope" },
  { id: "adventurous", themes: ["adventure", "travel", "fantasy"], movieGenres: "12|14", tvGenres: "10759|10765", music: ["soundtrack", "folk rock"], bookSubjects: ["adventure", "travel"], colors: ["#FB923C", "#34D399"], energy: 5, photo: "mountain road travel" },
];

export const MOOD_BY_ID = Object.fromEntries(MOODS.map((m) => [m.id, m])) as Record<MoodId, Mood>;

export function isMoodId(v: string): v is MoodId {
  return v in MOOD_BY_ID;
}
