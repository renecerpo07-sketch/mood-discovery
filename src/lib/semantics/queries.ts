/**
 * From a semantic vector to provider queries (candidate generation).
 * These maps only decide WHERE to look for candidates; every candidate is then analyzed from its
 * own verified metadata and ranked, so a loose query can widen the pool but never fake a match.
 */
import { THEME_SEM } from "./engine-maps";

/** Music styles that tend to carry a dimension (used to pick Deezer style playlists). */
export const DIM_TO_MUSIC_STYLE: Record<string, string[]> = {
  "atm.dreamlike": ["dream pop", "shoegaze"], "emo.melancholy": ["sadcore", "indie folk"], "emo.sadness": ["slowcore", "sad songs"],
  "atm.nocturnal": ["trip hop", "alternative r&b"], "atm.dark": ["darkwave", "post-punk"], "emo.nostalgia": ["city pop", "new wave"],
  "atm.intimate": ["singer-songwriter", "acoustic"], "atm.contemplative": ["ambient", "modern classical"], "atm.cinematic": ["soundtrack", "baroque pop"],
  "atm.epic": ["post-rock", "epic"], "emo.euphoria": ["dance", "disco"], "emo.tranquility": ["lo-fi", "chill"], "emo.romance": ["soul", "bolero"],
  "atm.surreal": ["psychedelic", "art pop"], "atm.mysterious": ["trip hop", "dark ambient"], "emo.tension": ["industrial", "post-punk"],
  "atm.unsettling": ["dark ambient", "experimental"], "emo.happiness": ["indie pop", "funk"], "atm.pastoral": ["folk", "americana"],
  "emo.introspection": ["indie folk", "singer-songwriter"], "atm.urban": ["hip hop", "jazz"], "sty.experimental": ["experimental", "art rock"],
  "emo.anger": ["punk", "metal"], "emo.hope": ["indie pop", "gospel"], "emo.inspiration": ["post-rock", "soundtrack"], "atm.cozy": ["bossa nova", "lo-fi"],
  "sty.retro": ["new wave", "synthwave"], "atm.fantastic": ["celtic", "soundtrack"], "emo.wonder": ["soundtrack", "ambient"],
  "atm.dystopian": ["industrial", "synthwave"], "emo.loneliness": ["slowcore", "sadcore"], "emo.anxiety": ["post-punk", "emo"],
  "atm.minimalist": ["minimal", "ambient"], "sty.baroque": ["baroque pop", "chamber pop"], "thm.youth": ["indie rock", "emo"],
};

/** Book subjects (Google Books / Open Library) that tend to carry a dimension. */
export const DIM_TO_BOOK_SUBJECT: Record<string, string> = {
  "emo.loneliness": "loneliness", "thm.isolation": "loneliness", "thm.memory": "memory", "emo.nostalgia": "memory", "thm.existential": "existentialism",
  "sty.psychological": "psychological fiction", "atm.dreamlike": "magical realism", "atm.surreal": "surrealism", "thm.growing-up": "coming of age",
  "thm.youth": "coming of age", "thm.loss": "grief", "emo.sadness": "grief", "atm.dystopian": "dystopias", "emo.mystery": "mystery",
  "thm.crime": "crime", "atm.fantastic": "fantasy", "emo.romance": "love stories", "thm.love": "love stories", "thm.madness": "mental illness",
  "thm.identity": "identity", "atm.dark": "gothic fiction", "atm.unsettling": "horror", "thm.family": "families", "thm.nature": "nature",
  "thm.war": "war", "sty.poetic": "poetry", "emo.humor": "humorous fiction", "thm.time": "time travel", "thm.technology": "artificial intelligence",
  "thm.journey": "voyages and travels", "emo.melancholy": "melancholy", "emo.introspection": "self-knowledge", "thm.death": "death",
  "thm.society": "social problems", "thm.art": "artists", "emo.hope": "hope", "emo.inspiration": "inspirational", "atm.epic": "epic literature",
  "thm.faith": "spiritual life", "emo.tension": "suspense", "atm.urban": "city and town life", "thm.sexuality": "sexual orientation",
};

/** Legacy theme ids (that the existing TMDB/Wikidata/TVmaze genre maps understand) best matching a vector. */
export function themesForVector(v: Record<string, number>, n = 4): string[] {
  const scores = Object.entries(THEME_SEM).map(([theme, spec]) => {
    let s = 0;
    for (const p of spec.split(/\s+/)) {
      const [d, w] = p.split(":");
      s += (v[d] ?? 0) * Number(w);
    }
    return [theme, s] as const;
  });
  return scores.filter(([, s]) => s > 0.15).sort((a, b) => b[1] - a[1]).slice(0, n).map(([t]) => t);
}

const top = (v: Record<string, number>) => Object.entries(v).sort((a, b) => b[1] - a[1]).map(([d]) => d);

export function musicStylesForVector(v: Record<string, number>, n = 4) {
  const out: string[] = [];
  for (const d of top(v)) for (const s of DIM_TO_MUSIC_STYLE[d] ?? []) if (!out.includes(s) && out.length < n) out.push(s);
  return out;
}

export function bookSubjectsForVector(v: Record<string, number>, n = 3) {
  const out: string[] = [];
  for (const d of top(v)) {
    const s = DIM_TO_BOOK_SUBJECT[d];
    if (s && !out.includes(s) && out.length < n) out.push(s);
  }
  return out;
}
