/**
 * Music genre FAMILIES: the "key ideas" that tell what kind of music a song is.
 * A family groups verified genre labels (Deezer genre + Wikidata artist genres) that share a sound
 * and a feeling, e.g. dream pop, shoegaze and slowcore → "dream-pop". The family name and its
 * key idea (sem.family.<id>.name / .idea in the locales) are shown on music cards, and shared
 * families feed the genre facet of the similarity.
 *
 * Only labels the providers actually return are matched; a song with no recognised label gets no
 * family (no guessing).
 */
import { normText } from "./text";

export const MUSIC_FAMILIES: Record<string, string[]> = {
  "dream-pop": ["dream pop", "shoegaze", "ethereal wave", "slowcore", "sadcore", "chillwave", "bedroom pop", "noise pop"],
  "art-pop": ["baroque pop", "chamber pop", "art pop", "orchestral pop", "sophisti-pop", "art rock"],
  "indie-alt": ["indie rock", "indie pop", "alternative rock", "alternative", "alternativo", "rock alternativo", "britpop", "post-punk revival", "garage rock revival", "indie", "jangle pop", "lo-fi"],
  psychedelic: ["psychedelic rock", "psychedelic pop", "neo-psychedelia", "psychedelic music", "space rock", "krautrock", "stoner rock"],
  rock: ["rock", "rock music", "hard rock", "classic rock", "blues rock", "grunge", "pop rock", "soft rock", "southern rock", "progressive rock", "glam rock"],
  punk: ["punk rock", "punk", "hardcore punk", "post-punk", "pop punk", "emo", "post-hardcore", "riot grrrl"],
  metal: ["heavy metal", "metal", "thrash metal", "death metal", "doom metal", "black metal", "nu metal", "metalcore", "alternative metal", "gothic metal"],
  "folk-songwriter": ["folk", "folk music", "indie folk", "singer-songwriter", "folk rock", "americana", "acoustic", "contemporary folk", "freak folk", "chamber folk"],
  country: ["country", "country music", "country pop", "bluegrass", "alternative country", "outlaw country"],
  pop: ["pop", "pop music", "dance-pop", "electropop", "teen pop", "k-pop", "j-pop", "europop", "power pop", "pop soul", "bubblegum pop"],
  "synth-wave": ["synth-pop", "synthpop", "new wave", "synthwave", "darkwave", "coldwave", "electroclash", "new romantic", "gothic rock"],
  electronic: ["electronic dance music", "edm", "house music", "house", "techno", "trance", "dance", "disco", "french house", "electro house", "dubstep", "drum and bass", "uk garage", "nu-disco", "big beat", "electronic music", "electronica", "electro"],
  "trip-hop": ["trip hop", "downtempo", "chillout", "chill-out", "chill", "lo-fi hip hop", "nu jazz", "acid jazz"],
  ambient: ["ambient", "ambient music", "experimental music", "experimental", "drone", "modern classical", "neoclassical", "idm", "glitch", "minimal music", "post-rock", "experimental rock"],
  "hip-hop": ["hip hop", "hip-hop", "hip hop music", "rap", "trap", "trap music", "boom bap", "grime", "drill", "conscious hip hop", "alternative hip hop", "gangsta rap", "pop rap"],
  "rnb-soul": ["r&b", "rhythm and blues", "contemporary r&b", "alternative r&b", "neo soul", "soul", "soul music", "funk", "motown", "quiet storm", "pop soul"],
  "jazz-blues": ["jazz", "blues", "bossa nova", "swing", "bebop", "smooth jazz", "vocal jazz", "jazz fusion", "cool jazz"],
  "latin-urban": ["reggaeton", "reguetón", "latin trap", "trap latino", "dembow", "urbano latino", "latin urban", "moombahton"],
  "latin-roots": ["salsa", "bachata", "cumbia", "bolero", "tango", "merengue", "latin music", "latin pop", "latina", "regional mexicano", "música mexicana", "mariachi", "ranchera", "corrido", "flamenco", "nueva canción", "son cubano", "vallenato"],
  "classical-score": ["classical music", "classical", "clásica", "opera", "soundtrack", "film score", "bandas sonoras", "film soundtrack", "orchestral music", "contemporary classical"],
  reggae: ["reggae", "dub", "ska", "dancehall", "roots reggae"],
  afro: ["afrobeats", "afrobeat", "amapiano", "afropop", "highlife", "afro house"],
};

export const FAMILY_IDS = Object.keys(MUSIC_FAMILIES);

const CUES = Object.entries(MUSIC_FAMILIES)
  .flatMap(([family, cues]) => cues.map((cue) => ({ family, cue: normText(cue) })))
  .sort((a, b) => b.cue.length - a.cue.length);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RES = CUES.map((c) => ({ ...c, re: new RegExp(`(^|[^a-z0-9])${escape(c.cue)}($|[^a-z0-9])`) }));

/** Family of one genre label: the most specific (longest) matching cue wins ("dream pop" > "pop"). */
export function familyOf(label: string): string | null {
  const n = normText(label);
  if (!n) return null;
  for (const c of RES) if (c.re.test(n)) return c.family;
  return null;
}

/**
 * Families of a song, strongest first. Specific labels (Wikidata artist genres) weigh more than the
 * single broad Deezer genre, so "Rock" from Deezer does not hide "dream pop" from Wikidata.
 */
export function musicFamilies(genres: string[], tags: string[]): { families: string[]; styles: string[] } {
  const score = new Map<string, number>();
  const styles: string[] = [];
  const add = (label: string, w: number) => {
    const f = familyOf(label);
    if (!f) return;
    score.set(f, (score.get(f) ?? 0) + w);
    const clean = label.trim();
    if (!styles.some((s) => normText(s) === normText(clean))) styles.push(clean);
  };
  tags.forEach((t) => add(t, 1));
  genres.forEach((g) => add(g, 0.5));
  const families = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f);
  // Styles of the main family first ("dream pop" before a generic "rock music"), max 6.
  const rank = (label: string) => {
    const i = families.indexOf(familyOf(label) ?? "");
    return i < 0 ? 99 : i;
  };
  const ordered = styles.map((st, i) => ({ st, i })).sort((x, y) => rank(x.st) - rank(y.st) || x.i - y.i).map((x) => x.st);
  return { families, styles: ordered.slice(0, 6) };
}
