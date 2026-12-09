/**
 * Cross-category theme taxonomy.
 * Maps provider genres/categories/keywords (Spanish or English) to canonical
 * themes so that a film, an album and a book can be compared on common ground.
 * Rule-based and transparent: this is NOT machine learning.
 */

export type Theme =
  | "mystery" | "thriller" | "crime" | "drama" | "romance" | "comedy" | "adventure" | "action"
  | "fantasy" | "scifi" | "horror" | "history" | "war" | "family" | "animation" | "documentary"
  | "music" | "western" | "biography" | "philosophy" | "poetry" | "psychology" | "self-help"
  | "spirituality" | "nature" | "travel" | "coming-of-age" | "melancholy" | "nostalgia" | "calm"
  | "energy" | "joy" | "inspiration" | "society" | "science" | "dark" | "dreamy" | "urban";

export const THEME_LABEL: Record<Theme, string> = {
  mystery: "misterio", thriller: "suspense", crime: "crimen", drama: "drama", romance: "romance",
  comedy: "comedia", adventure: "aventura", action: "acción", fantasy: "fantasía", scifi: "ciencia ficción",
  horror: "terror", history: "historia", war: "bélico", family: "familia", animation: "animación",
  documentary: "documental", music: "música", western: "western", biography: "biografía",
  philosophy: "filosofía", poetry: "poesía", psychology: "psicología", "self-help": "crecimiento personal",
  spirituality: "espiritualidad", nature: "naturaleza", travel: "viajes", "coming-of-age": "crecer",
  melancholy: "melancolía", nostalgia: "nostalgia", calm: "calma", energy: "energía", joy: "alegría",
  inspiration: "inspiración", society: "sociedad", science: "ciencia", dark: "atmósfera oscura",
  dreamy: "atmósfera onírica", urban: "vida urbana",
};

/** Accent-insensitive, lower-case normalization. */
export function norm(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9&+\- ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** [substring cues] → themes. Cues are matched against normalized genre/keyword strings. */
const RULES: Array<[string[], Theme[]]> = [
  // Film / TV genres (es + en)
  [["misterio", "mystery", "detective", "whodunit", "enigma"], ["mystery"]],
  [["suspense", "thriller", "suspenso", "espionage", "espionaje"], ["thriller", "dark"]],
  [["crimen", "crime", "policiac", "noir", "mafia", "gangster", "heist", "serial killer"], ["crime", "dark"]],
  [["drama"], ["drama"]],
  [["romance", "romantic", "romantica", "love", "amor", "bolero", "balada"], ["romance"]],
  [["comedia", "comedy", "humor", "humour", "satire", "satira", "sitcom"], ["comedy", "joy"]],
  [["aventura", "adventure", "action & adventure", "explorer", "quest"], ["adventure"]],
  [["accion", "action", "martial arts"], ["action", "energy"]],
  [["fantasia", "fantasy", "sci-fi & fantasy", "magic", "magia", "fairy", "dragons", "mythology", "mitologia"], ["fantasy", "dreamy"]],
  [["ciencia ficcion", "science fiction", "sci-fi", "scifi", "dystopia", "distopia", "space", "espacio", "cyberpunk", "robot", "time travel", "science-fiction"], ["scifi"]],
  [["terror", "horror", "ghost", "fantasma", "supernatural", "sobrenatural", "gothic", "gotic"], ["horror", "dark"]],
  [["historia", "history", "historical", "historic", "period piece", "epoca"], ["history", "nostalgia"]],
  [["belica", "war", "guerra", "war & politics", "military"], ["war", "history"]],
  [["familia", "family", "kids", "children", "infantil", "juvenile"], ["family"]],
  [["animacion", "animation", "anime"], ["animation"]],
  [["documental", "documentary", "true crime"], ["documentary"]],
  [["musica", "music", "musical"], ["music"]],
  [["western", "cowboy"], ["western", "adventure"]],
  [["biografia", "biography", "autobiography", "memoir", "memorias"], ["biography"]],
  [["coming of age", "coming-of-age", "adolescen", "teen", "young adult", "juvenil", "high school", "bildungsroman"], ["coming-of-age"]],
  [["politic", "society", "sociedad", "social", "news", "reality"], ["society"]],
  // Books (Google Books / Open Library subjects)
  [["philosophy", "filosofia", "existential", "existencial"], ["philosophy"]],
  [["poetry", "poesia", "poems", "poemas"], ["poetry", "melancholy"]],
  [["psychology", "psicologia", "psychological", "psicologic", "mental health"], ["psychology"]],
  [["self-help", "self help", "autoayuda", "personal growth", "motivation", "success", "productividad", "habits"], ["self-help", "inspiration"]],
  [["religion", "spiritual", "espiritual", "meditation", "meditacion", "mindfulness", "buddhism"], ["spirituality", "calm"]],
  [["nature", "naturaleza", "animals", "ecology", "ecologia", "environment", "ocean", "mountain"], ["nature", "calm"]],
  [["travel", "viaje", "road trip", "journey", "voyage"], ["travel", "adventure"]],
  [["science", "ciencia", "physics", "biology", "astronomy", "mathemat"], ["science"]],
  [["nostalgia", "nostalgic", "retro", "memory", "memoria", "childhood", "infancia", "80s", "70s", "60s", "oldies", "vintage"], ["nostalgia"]],
  [["sad", "triste", "grief", "duelo", "loss", "loneliness", "soledad", "death", "muerte", "melanchol", "melancol"], ["melancholy"]],
  [["friendship", "amistad", "hope", "esperanza", "inspiring", "inspirador", "underdog", "sports", "deporte"], ["inspiration"]],
  [["city", "ciudad", "urban", "new york", "street"], ["urban"]],
  [["dream", "sueno", "surreal", "magical realism", "realismo magico"], ["dreamy"]],
  // Music genres (Deezer genres + playlist styles)
  [["indie folk", "folk", "singer-songwriter", "cantautor", "acoustic", "acustic"], ["calm", "melancholy"]],
  [["ambient", "new age", "drone"], ["calm", "dreamy"]],
  [["lo-fi", "lofi", "chill", "downtempo", "bossa nova"], ["calm"]],
  [["classical", "clasica", "orchestra", "piano", "baroque", "opera"], ["calm", "nostalgia"]],
  [["jazz", "swing", "bebop"], ["calm", "nostalgia", "urban"]],
  [["blues"], ["melancholy", "nostalgia"]],
  [["soul", "r&b", "rnb", "neo soul", "motown"], ["romance", "nostalgia"]],
  [["dream pop", "shoegaze", "slowcore", "sadcore", "emo", "post-rock"], ["melancholy", "dreamy"]],
  [["synthwave", "new wave", "disco", "city pop", "italo"], ["nostalgia", "energy"]],
  [["pop", "dance", "k-pop", "j-pop", "europop"], ["joy", "energy"]],
  [["reggaeton", "latin pop", "latin music", "musica latina", "salsa", "cumbia", "bachata", "merengue", "afrobeat", "dancehall"], ["joy", "energy"]],
  [["rock", "garage", "grunge", "britpop", "alternative", "alternativo"], ["energy"]],
  [["punk", "hardcore"], ["energy", "society"]],
  [["metal", "industrial", "doom"], ["energy", "dark"]],
  [["hip hop", "hip-hop", "rap", "trap", "drill", "grime"], ["energy", "urban", "society"]],
  [["electronic", "electronica", "electro", "techno", "house", "edm", "trance", "drum and bass"], ["energy", "urban"]],
  [["soundtrack", "peliculas/juegos", "films/games", "score", "banda sonora", "cinematic", "epic"], ["adventure", "inspiration"]],
  [["gospel", "worship"], ["spirituality", "inspiration"]],
  [["trova", "nueva cancion", "tango", "fado", "flamenco", "chanson"], ["nostalgia", "melancholy"]],
  [["trip hop", "darkwave", "goth", "witch house"], ["dark", "mystery"]],
];

/**
 * Short music cues must match a whole word ("pop" ≠ "population", "rock" ≠ "Rockefeller").
 * Every other cue must match at the start of a word, so stems like "melanchol" still work.
 */
const WHOLE_WORD = new Set(["pop", "rock", "rap", "trap", "soul", "dance", "metal", "punk", "disco", "emo", "folk", "house", "score", "epic", "drill", "swing", "war", "teen", "love", "amor", "sad", "city", "dream", "space", "magic", "ghost", "news", "social", "street", "retro", "memory", "loss", "hope", "art"]);
const cueRegex = new Map<string, RegExp>();
function matches(text: string, cue: string) {
  let re = cueRegex.get(cue);
  if (!re) {
    const esc = cue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    re = new RegExp(WHOLE_WORD.has(cue) ? `(^|[^a-z0-9])${esc}([^a-z0-9]|$)` : `(^|[^a-z0-9])${esc}`);
    cueRegex.set(cue, re);
  }
  return re.test(text);
}

/** Extract canonical themes from any list of free-text labels. */
export function themesFrom(labels: string[]): Set<Theme> {
  const out = new Set<Theme>();
  for (const raw of labels) {
    const s = norm(raw);
    if (!s) continue;
    if (raw in THEME_LABEL) out.add(raw as Theme);
    for (const [cues, themes] of RULES) {
      if (cues.some((c) => matches(s, c))) themes.forEach((t) => out.add(t));
    }
  }
  return out;
}

/* ---------- theme → provider query maps (for Cross Discovery and Mood Explorer) ---------- */

export const THEME_TO_TMDB_MOVIE: Partial<Record<Theme, number[]>> = {
  mystery: [9648], thriller: [53], crime: [80], drama: [18], romance: [10749], comedy: [35],
  adventure: [12], action: [28], fantasy: [14], scifi: [878], horror: [27], history: [36],
  war: [10752], family: [10751], animation: [16], documentary: [99], music: [10402], western: [37],
  dreamy: [14], dark: [53], nostalgia: [36], joy: [35], inspiration: [18], "coming-of-age": [18],
  melancholy: [18], biography: [36], travel: [12], nature: [99], science: [878], society: [18],
};

export const THEME_TO_TMDB_TV: Partial<Record<Theme, number[]>> = {
  mystery: [9648], thriller: [9648], crime: [80], drama: [18], comedy: [35], adventure: [10759],
  action: [10759], fantasy: [10765], scifi: [10765], history: [10768], war: [10768], family: [10751],
  animation: [16], documentary: [99], western: [37], society: [10768], dreamy: [10765], dark: [80],
  joy: [35], inspiration: [18], melancholy: [18], romance: [18], "coming-of-age": [18], nostalgia: [18],
  horror: [9648], science: [99], nature: [99],
};

/** Music styles per theme: used to find Deezer playlists (and their tracks) for a theme. */
export const THEME_TO_MUSIC: Partial<Record<Theme, string[]>> = {
  mystery: ["trip hop", "darkwave"], thriller: ["darkwave", "industrial"], crime: ["trip hop", "hip hop"],
  drama: ["chamber pop", "indie folk"], romance: ["bolero", "soul", "r&b"], comedy: ["pop", "funk"],
  adventure: ["soundtrack", "epic"], action: ["rock", "electronic"], fantasy: ["dream pop", "celtic"],
  scifi: ["synthwave", "ambient"], horror: ["dark ambient", "doom metal"], history: ["classical", "folk"],
  war: ["classical"], family: ["pop"], animation: ["soundtrack"], documentary: ["ambient"],
  music: ["jazz"], western: ["country", "americana"], biography: ["singer-songwriter"],
  philosophy: ["post-rock", "ambient"], poetry: ["singer-songwriter", "cantautor"], psychology: ["post-rock"],
  "self-help": ["indie pop"], spirituality: ["new age", "gospel"], nature: ["ambient", "folk"],
  travel: ["world", "bossa nova"], "coming-of-age": ["indie rock", "emo"], melancholy: ["sadcore", "indie folk", "slowcore"],
  nostalgia: ["city pop", "new wave", "soul"], calm: ["lo-fi", "ambient", "bossa nova"], energy: ["rock", "dance", "reggaeton"],
  joy: ["pop", "latin pop", "disco"], inspiration: ["soundtrack", "indie pop"], society: ["hip hop", "punk"],
  science: ["electronic"], dark: ["darkwave", "trip hop"], dreamy: ["dream pop", "shoegaze"], urban: ["hip hop", "jazz"],
};

export const THEME_TO_BOOK_SUBJECT: Partial<Record<Theme, string>> = {
  mystery: "mystery", thriller: "thriller", crime: "crime fiction", drama: "literary fiction", romance: "romance",
  comedy: "humor", adventure: "adventure", action: "action", fantasy: "fantasy", scifi: "science fiction",
  horror: "horror", history: "historical fiction", war: "war", family: "family", animation: "graphic novels",
  documentary: "nonfiction", music: "music", western: "western", biography: "biography", philosophy: "philosophy",
  poetry: "poetry", psychology: "psychology", "self-help": "self-help", spirituality: "spirituality", nature: "nature",
  travel: "travel", "coming-of-age": "coming of age", melancholy: "grief", nostalgia: "memoir", calm: "mindfulness",
  energy: "sports", joy: "humor", inspiration: "inspirational", society: "social science", science: "science",
  dark: "gothic", dreamy: "magical realism", urban: "city life",
};

export function joinThemes(themes: Theme[], max = 3) {
  const labels = themes.slice(0, max).map((t) => THEME_LABEL[t]);
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} y ${labels[labels.length - 1]}`;
}
