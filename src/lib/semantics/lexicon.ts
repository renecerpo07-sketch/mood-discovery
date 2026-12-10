/**
 * MOOD semantic lexicon: verified labels and words → semantic dimensions.
 *
 * Each rule maps cues (normalized, accent-free; English and Spanish, plus the German/French
 * forms that appear in Open Library subjects) to weighted dimensions. The weights encode
 * widely shared critical vocabulary — "dream pop" is dreamlike and reverb-heavy, "neo-noir"
 * is dark, nocturnal and tense — not facts about any specific work. The analyzer records
 * which cue produced each dimension, so every inference can be traced back to real metadata.
 *
 * Rules marked `text: false` are only trusted on labels (genres, subjects, tags), never on
 * free text, because the word is too ambiguous in a synopsis ("pop", "house", "drama").
 */

export interface LexRule {
  cues: string[];
  dims: string; // "emo.melancholy:.8 atm.dreamlike:.6"
  text?: boolean; // default true: may also match synopsis text
}

const r = (cues: string[], dims: string, text = true): LexRule => ({ cues, dims, text });

export const LEXICON: LexRule[] = [
  /* ------------------------------ music genres ------------------------------ */
  r(["dream pop", "dreampop"], "atm.dreamlike:.9 emo.melancholy:.5 emo.nostalgia:.4 sty.alternative:.6 frm.reverb:.9 frm.lush-production:.6 frm.synth:.3 frm.slow-tempo:.4", false),
  r(["shoegaze", "shoegazing"], "atm.dreamlike:.8 emo.melancholy:.4 sty.alternative:.7 frm.reverb:1 frm.guitar:.8 frm.lush-production:.6", false),
  r(["sadcore", "slowcore"], "emo.sadness:.8 emo.melancholy:.9 emo.introspection:.6 atm.intimate:.6 atm.melancholic:.8 sty.independent:.5 frm.slow-tempo:.9 frm.sparse:.6 frm.low-energy:.7", false),
  r(["baroque pop", "chamber pop", "orchestral pop"], "atm.cinematic:.8 emo.nostalgia:.6 emo.romance:.4 sty.baroque:.9 sty.retro:.5 frm.orchestral:.8 frm.lush-production:.8 frm.vocal-focus:.5", false),
  r(["trip hop", "trip-hop"], "atm.dark:.6 atm.nocturnal:.8 atm.mysterious:.6 atm.urban:.4 emo.melancholy:.5 emo.mystery:.4 sty.alternative:.6 frm.electronic:.6 frm.slow-tempo:.7 frm.rhythmic:.5", false),
  r(["psychedelic pop", "psychedelic rock", "psychedelia", "psicodel"], "atm.dreamlike:.7 atm.surreal:.6 sty.experimental:.4 sty.retro:.5 frm.reverb:.5 frm.guitar:.4", false),
  r(["indie pop"], "sty.independent:.8 sty.alternative:.5 emo.happiness:.3 emo.nostalgia:.3 frm.mid-tempo:.5", false),
  r(["indie rock"], "sty.independent:.8 sty.alternative:.7 frm.guitar:.8 frm.mid-tempo:.4 emo.nostalgia:.2", false),
  r(["indie folk", "folk rock", "contemporary folk", "freak folk", "chamber folk"], "frm.acoustic:.9 frm.guitar:.6 atm.intimate:.7 atm.pastoral:.6 emo.melancholy:.5 emo.introspection:.6 emo.nostalgia:.4 sty.independent:.6 frm.lyrical:.6", false),
  r(["folk", "folk music"], "frm.acoustic:.8 atm.pastoral:.5 atm.intimate:.5 emo.nostalgia:.4 sty.classic:.3 frm.lyrical:.5", false),
  r(["singer-songwriter", "singer songwriter", "cantautor", "trova", "nueva cancion"], "atm.intimate:.8 emo.introspection:.7 frm.lyrical:.9 frm.vocal-focus:.7 frm.acoustic:.6 sty.poetic:.5", false),
  r(["ambient", "dark ambient", "drone music"], "atm.contemplative:.9 atm.minimalist:.7 emo.tranquility:.7 atm.dreamlike:.5 sty.experimental:.4 frm.electronic:.5 frm.sparse:.8 frm.low-energy:.9 frm.slow-tempo:.8", false),
  r(["new age"], "emo.tranquility:.8 atm.contemplative:.6 frm.low-energy:.8 frm.synth:.4", false),
  r(["post-rock", "post rock"], "atm.cinematic:.9 atm.epic:.6 atm.contemplative:.6 emo.melancholy:.5 emo.inspiration:.5 sty.experimental:.5 frm.guitar:.7 frm.lush-production:.5", false),
  r(["post-punk", "post punk", "coldwave", "cold wave", "darkwave", "gothic rock", "goth rock"], "atm.dark:.8 atm.nocturnal:.6 emo.melancholy:.6 emo.anxiety:.4 sty.alternative:.7 sty.retro:.4 frm.synth:.4 frm.guitar:.5 frm.rhythmic:.5", false),
  r(["new wave", "synth-pop", "synthpop", "synth pop"], "emo.nostalgia:.7 sty.retro:.7 frm.synth:.9 frm.electronic:.6 frm.danceable:.6 frm.mid-tempo:.5 atm.urban:.4 atm.nocturnal:.4", false),
  r(["synthwave", "retrowave", "outrun", "vaporwave", "chillwave"], "emo.nostalgia:.9 sty.retro:.9 atm.nocturnal:.7 atm.dreamlike:.5 atm.urban:.5 frm.synth:1 frm.electronic:.8", false),
  r(["city pop"], "emo.nostalgia:.9 emo.happiness:.5 sty.retro:.8 atm.urban:.8 atm.nocturnal:.5 frm.danceable:.5 frm.lush-production:.5", false),
  r(["electropop", "electro-pop", "dance-pop", "dance pop", "europop", "k-pop", "j-pop"], "emo.euphoria:.6 emo.happiness:.6 sty.commercial:.8 frm.electronic:.7 frm.danceable:.9 frm.high-energy:.7 frm.fast-tempo:.5", false),
  r(["pop music", "pop", "pop rock"], "sty.commercial:.4 emo.happiness:.3 frm.vocal-focus:.5", false),
  r(["teen pop", "bubblegum pop"], "sty.commercial:.8 emo.happiness:.6 thm.youth:.5 frm.danceable:.5", false),
  r(["alternative r&b", "alternative rnb", "pbr&b", "neo soul", "neo-soul"], "atm.nocturnal:.7 atm.intimate:.7 emo.romance:.6 emo.melancholy:.4 sty.alternative:.7 frm.vocal-focus:.8 frm.slow-tempo:.5 frm.lush-production:.5 frm.synth:.4", false),
  r(["rhythm and blues", "r&b", "rnb", "soul music", "soul", "motown"], "emo.romance:.7 emo.nostalgia:.4 atm.intimate:.5 frm.vocal-focus:.9 frm.rhythmic:.5 sty.classic:.4", false),
  r(["blues"], "emo.melancholy:.8 emo.sadness:.5 emo.nostalgia:.5 sty.classic:.6 frm.guitar:.7 frm.vocal-focus:.6 sty.raw:.4", false),
  r(["jazz", "bebop", "cool jazz", "vocal jazz", "swing music"], "atm.nocturnal:.7 atm.urban:.6 atm.intimate:.5 emo.melancholy:.3 sty.classic:.6 sty.artistic:.5 frm.piano:.5 frm.acoustic:.5", false),
  r(["free jazz", "avant-garde jazz", "avant-garde music", "noise music", "musique concrete"], "sty.avant-garde:1 sty.experimental:.9 atm.chaotic:.6 frm.sparse:.3", false),
  r(["experimental music", "experimental pop", "art pop", "art rock"], "sty.experimental:.9 sty.artistic:.8 sty.avant-garde:.5 atm.surreal:.4", false),
  r(["classical music", "classical", "clasica", "baroque music", "romantic music", "contemporary classical", "modern classical", "neoclassical"], "sty.classic:.8 sty.artistic:.6 atm.contemplative:.6 atm.cinematic:.5 frm.orchestral:.8 frm.piano:.5 frm.acoustic:.6", false),
  r(["minimalism", "minimal music", "minimalist"], "atm.minimalist:1 atm.contemplative:.6 frm.sparse:.8 sty.artistic:.5"),
  r(["opera"], "atm.epic:.6 atm.cinematic:.6 emo.romance:.5 sty.classic:.8 frm.orchestral:.9 frm.vocal-focus:.8", false),
  r(["film score", "soundtrack", "film music", "bandas sonoras", "peliculas/juegos", "films/games", "cinematic"], "atm.cinematic:1 atm.epic:.5 emo.wonder:.4 frm.orchestral:.7 frm.lush-production:.5"),
  r(["lo-fi", "lofi", "lo fi", "bedroom pop"], "sty.lo-fi:1 atm.intimate:.7 atm.cozy:.6 emo.tranquility:.5 emo.nostalgia:.4 sty.independent:.6 frm.sparse:.4 frm.low-energy:.6", false),
  r(["chill", "downtempo", "chillout", "chill-out"], "emo.tranquility:.6 atm.cozy:.3 frm.slow-tempo:.7 frm.low-energy:.7 frm.electronic:.4", false),
  r(["bossa nova", "samba", "mpb"], "emo.tranquility:.6 emo.nostalgia:.5 emo.romance:.5 atm.cozy:.5 frm.acoustic:.7 frm.guitar:.6 frm.rhythmic:.6", false),
  r(["bolero", "ranchera", "tango", "fado", "chanson", "copla"], "emo.romance:.7 emo.melancholy:.7 emo.nostalgia:.8 atm.intimate:.5 sty.classic:.6 frm.vocal-focus:.8 frm.lyrical:.7", false),
  r(["flamenco"], "emo.melancholy:.6 emo.tension:.4 sty.classic:.5 sty.raw:.5 frm.acoustic:.8 frm.guitar:.8 frm.rhythmic:.8 frm.vocal-focus:.7", false),
  r(["reggaeton", "latin trap", "dembow", "urbano latino", "latin urban"], "emo.euphoria:.7 sty.commercial:.7 atm.urban:.6 atm.nocturnal:.4 frm.danceable:1 frm.rhythmic:.9 frm.high-energy:.7", false),
  r(["latin pop", "latin music", "musica latina", "salsa", "cumbia", "bachata", "merengue", "afrobeats", "afrobeat", "dancehall", "reggae"], "emo.happiness:.7 emo.euphoria:.5 frm.danceable:.9 frm.rhythmic:.9 frm.high-energy:.6", false),
  r(["disco", "funk", "nu-disco", "italo disco"], "emo.euphoria:.8 emo.happiness:.7 emo.nostalgia:.5 sty.retro:.6 atm.nocturnal:.5 frm.danceable:1 frm.rhythmic:.8 frm.high-energy:.7", false),
  r(["house music", "deep house", "techno", "trance", "edm", "electronic dance", "drum and bass", "dubstep", "uk garage"], "emo.euphoria:.8 atm.nocturnal:.7 atm.urban:.6 frm.electronic:1 frm.danceable:.9 frm.high-energy:.8 frm.fast-tempo:.7 frm.rhythmic:.8", false),
  r(["electronic music", "electronica", "electronic", "electro", "idm", "intelligent dance"], "frm.electronic:1 frm.synth:.6 sty.contemporary:.4", false),
  r(["hip hop", "hip-hop", "rap", "conscious hip hop", "boom bap"], "atm.urban:.9 thm.society:.5 thm.identity:.4 frm.rhythmic:.9 frm.lyrical:.8 frm.vocal-focus:.7", false),
  r(["trap music", "trap", "drill", "grime"], "atm.urban:.9 atm.dark:.4 atm.nocturnal:.5 emo.anger:.3 frm.rhythmic:.9 frm.electronic:.6 frm.high-energy:.5", false),
  r(["emo", "emo pop", "midwest emo"], "emo.sadness:.6 emo.anxiety:.5 emo.loneliness:.4 thm.youth:.6 thm.growing-up:.5 sty.alternative:.6 frm.guitar:.7 frm.high-energy:.4", false),
  r(["alternative rock", "rock alternativo", "alternativo", "alternative"], "sty.alternative:.9 frm.guitar:.6 frm.high-energy:.3", false),
  r(["grunge"], "sty.alternative:.9 emo.anxiety:.4 emo.melancholy:.4 frm.guitar:.9 frm.high-energy:.6 sty.raw:.7", false),
  r(["punk rock", "punk", "hardcore punk"], "emo.anger:.8 emo.euphoria:.4 thm.society:.6 thm.freedom:.5 sty.raw:.9 frm.guitar:.8 frm.fast-tempo:.9 frm.high-energy:1", false),
  r(["heavy metal", "metal", "doom metal", "black metal", "industrial"], "atm.dark:.8 emo.anger:.6 emo.tension:.6 atm.chaotic:.5 frm.guitar:.8 frm.high-energy:.9", false),
  r(["rock music", "rock", "classic rock", "britpop", "garage rock"], "frm.guitar:.8 frm.high-energy:.35", false),
  r(["hard rock"], "frm.guitar:.9 frm.high-energy:.8 emo.euphoria:.4", false),
  r(["country", "americana", "bluegrass"], "atm.pastoral:.8 emo.nostalgia:.6 thm.home:.5 frm.acoustic:.7 frm.guitar:.7 frm.lyrical:.6", false),
  r(["gospel", "spiritual music", "christian music", "worship"], "thm.faith:1 emo.hope:.7 emo.inspiration:.5 frm.vocal-focus:.8", false),
  r(["piano"], "frm.piano:1 atm.intimate:.4", false),
  r(["acoustic", "acustico", "unplugged"], "frm.acoustic:1 atm.intimate:.6 frm.sparse:.4", false),
  r(["orchestral", "symphon", "orquest"], "frm.orchestral:1 atm.cinematic:.6 atm.epic:.4", false),

  /* ------------------------------ film / tv / book genres ------------------------------ */
  r(["neo-noir", "neo noir", "film noir", "noir"], "atm.dark:.9 atm.nocturnal:.8 atm.urban:.6 atm.mysterious:.6 emo.tension:.7 emo.mystery:.6 thm.crime:.8 sty.psychological:.4 sty.classic:.3", false),
  r(["psychological thriller", "psychological drama", "psychological horror", "suspense psicologico", "drama psicologico", "terror psicologico", "thriller psicologico", "psychological fiction", "psychological"], "sty.psychological:1 emo.introspection:.6 emo.anxiety:.6 emo.tension:.6 atm.unsettling:.7 frm.character-driven:.7 thm.madness:.4 thm.identity:.4"),
  r(["surrealism", "surrealist", "surrealismo", "surreal"], "atm.surreal:1 atm.dreamlike:.8 frm.symbolic:.8 frm.ambiguous:.8 sty.avant-garde:.6 sty.artistic:.6 thm.dreams-reality:.7"),
  r(["magical realism", "magic realism", "realismo magico"], "atm.dreamlike:.8 atm.fantastic:.6 sty.poetic:.7 frm.symbolic:.6 emo.wonder:.6 emo.nostalgia:.4"),
  r(["mystery", "misterio", "whodunit", "detective"], "emo.mystery:1 atm.mysterious:.8 frm.investigation:.8 emo.tension:.4"),
  r(["thriller", "suspense", "suspenso"], "emo.tension:1 emo.anxiety:.5 frm.fast-paced:.5 frm.plot-driven:.6", false),
  r(["crime", "crimen", "policiac", "gangster", "mafia", "heist", "true crime", "kriminal"], "thm.crime:1 thm.violence:.3 atm.dark:.25 emo.tension:.3"),
  r(["horror", "terror", "slasher"], "atm.dark:.9 atm.unsettling:.9 emo.anxiety:.8 emo.tension:.8"),
  r(["supernatural", "sobrenatural", "ghost", "fantasma", "haunted"], "atm.mysterious:.7 atm.unsettling:.6 atm.fantastic:.5 emo.mystery:.6"),
  r(["gothic", "gotic"], "atm.dark:.9 atm.mysterious:.7 atm.unsettling:.5 emo.melancholy:.5 sty.classic:.4 sty.baroque:.3"),
  r(["science fiction", "ciencia ficcion", "sci-fi", "science-fiction", "scifi"], "thm.technology:.7 emo.wonder:.6 atm.fantastic:.4 thm.existential:.3", false),
  r(["dystopia", "dystopian", "distopia", "distopico", "post-apocalyptic", "postapocal", "cyberpunk"], "atm.dystopian:1 atm.dark:.6 thm.society:.7 thm.power:.6 thm.technology:.5 emo.anxiety:.5 emo.uncertainty:.6"),
  r(["fantasy", "fantasia", "fantastic", "fantastico", "fairy tale", "cuento de hadas", "mythology", "mitologia", "sword and sorcery"], "atm.fantastic:1 emo.wonder:.8 atm.epic:.5 frm.epic-scale:.4 thm.journey:.4"),
  r(["adventure", "aventura", "abenteuer", "relatos de aventuras"], "thm.journey:.7 emo.wonder:.3 atm.epic:.3 frm.plot-driven:.4 frm.fast-paced:.3", false),
  r(["action", "accion", "martial arts", "artes marciales"], "emo.tension:.3 emo.euphoria:.3 frm.fast-paced:.8 frm.plot-driven:.6 thm.violence:.3", false),
  r(["war", "guerra", "belica", "military", "krieg"], "thm.war:1 thm.violence:.7 thm.death:.5 emo.sadness:.4 emo.tension:.6 atm.epic:.4"),
  r(["historical", "historic", "history", "historia", "period drama", "period piece", "de epoca", "historische"], "sty.classic:.4 thm.time:.4 emo.nostalgia:.4 atm.epic:.3", false),
  r(["romance", "romantic", "romantica", "romantico", "love story", "liebesbeziehung", "man-woman relationships", "love stories"], "emo.romance:1 thm.love:1 atm.intimate:.5"),
  r(["comedy", "comedia", "humor", "humour", "sitcom", "satire", "satira", "parody"], "emo.humor:1 emo.happiness:.6 frm.dialogue-driven:.4"),
  r(["satire", "satira", "black comedy", "dark comedy", "comedia negra", "humor negro"], "frm.satirical:1 thm.society:.6 emo.humor:.7 atm.dark:.3"),
  r(["drama"], "emo.introspection:.3 frm.character-driven:.5", false),
  r(["melodrama", "tearjerker"], "emo.sadness:.7 emo.romance:.5 thm.family:.3 frm.character-driven:.5"),
  r(["coming-of-age", "coming of age", "bildungsroman", "teen", "adolescen", "juvenil", "young adult", "high school", "college students", "student"], "thm.growing-up:1 thm.youth:.9 thm.identity:.6 emo.nostalgia:.5 emo.uncertainty:.4"),
  r(["family", "familia", "families", "parents", "mother", "father", "madre", "padre", "siblings"], "thm.family:1 atm.intimate:.4"),
  r(["animation", "animacion", "animated", "anime"], "sty.artistic:.4 atm.fantastic:.3", false),
  r(["documentary", "documental", "docuseries"], "sty.contemporary:.4 thm.society:.4 frm.investigation:.4", false),
  r(["biography", "biographical", "biografia", "biopic", "memoir", "memorias", "autobiography", "autobiograf"], "thm.identity:.6 thm.memory:.6 emo.inspiration:.4 frm.first-person:.6"),
  r(["musical film", "musical"], "emo.euphoria:.6 emo.happiness:.5 atm.cinematic:.5 thm.art:.6", false),
  r(["western", "cowboy"], "atm.pastoral:.5 atm.epic:.6 thm.violence:.5 thm.freedom:.5 sty.classic:.5"),
  r(["espionage", "espionaje", "spy"], "emo.tension:.8 emo.mystery:.6 thm.power:.6 frm.plot-driven:.7"),
  r(["legal drama", "medical drama", "procedural", "legal", "medical"], "frm.episodic:.7 frm.plot-driven:.6 thm.society:.4", false),
  r(["anthology"], "frm.episodic:1 frm.genre-bending:.4"),
  r(["miniseries", "mini-series", "limited series"], "frm.slow-burn:.3 frm.character-driven:.3", false),
  r(["reality", "talk show", "game show", "variety"], "sty.commercial:.8 frm.episodic:.8", false),
  r(["lgbt", "lgbtq", "queer", "gay", "lesbian", "homosexual"], "thm.sexuality:1 thm.identity:.8 emo.romance:.3"),
  r(["independent film", "indie film", "cine independiente", "arthouse", "art film", "cine de autor", "auteur"], "sty.independent:1 sty.artistic:.8 frm.character-driven:.5"),
  r(["experimental film", "avant-garde film", "experimental fiction", "cine experimental"], "sty.experimental:1 sty.avant-garde:.8 frm.nonlinear:.5 frm.ambiguous:.6"),
  r(["literary fiction", "literary", "belletristische", "litterature", "literatura"], "sty.artistic:.6 sty.poetic:.4 frm.character-driven:.6 emo.introspection:.5", false),
  r(["poetry", "poesia", "poems", "poemas", "poesie", "lyrik"], "sty.poetic:1 atm.intimate:.6 emo.introspection:.7 frm.lyrical:.6"),
  r(["philosophy", "filosofia", "philosophical", "existentialism", "existencialismo", "existential", "absurdism", "nihilism"], "thm.existential:1 emo.introspection:.8 atm.contemplative:.7 sty.psychological:.3"),
  r(["classic literature", "classics", "clasicos", "classic"], "sty.classic:.8", false),
  r(["epistolary", "diary", "diaries", "diario", "first-person narrative", "narrador en primera persona"], "frm.first-person:1 atm.intimate:.8 emo.introspection:.6"),
  r(["short stories", "cuentos", "relatos", "anthologies"], "frm.episodic:.8", false),
  r(["epic", "epica", "saga"], "atm.epic:1 frm.epic-scale:.9 thm.journey:.4"),

  /* ------------------------------ subjects & themes ------------------------------ */
  r(["dream", "dreams", "sueno", "suenos", "sueno y realidad", "dream and reality", "dreams and reality", "hallucination", "alucinacion"], "thm.dreams-reality:1 atm.dreamlike:.8 atm.surreal:.4 emo.mystery:.3"),
  r(["identity", "identidad", "self-concept", "autoconcepto", "personal identity", "identidad personal", "self-discovery", "doppelganger", "doble"], "thm.identity:1 emo.introspection:.6 emo.uncertainty:.4"),
  r(["memory", "memories", "memoria", "recuerdos", "remembrance", "amnesia", "recuerdo"], "thm.memory:1 emo.nostalgia:.8 emo.melancholy:.4"),
  r(["nostalgia", "nostalgic", "nostalgico", "yesteryear", "bygone"], "emo.nostalgia:1 thm.memory:.5 thm.time:.4"),
  r(["childhood", "infancia", "kindheit", "enfance"], "thm.growing-up:.7 thm.memory:.6 emo.nostalgia:.7"),
  r(["grief", "mourning", "duelo", "luto", "bereavement", "loss", "perdida", "trauer"], "thm.loss:1 emo.sadness:.9 emo.melancholy:.8 thm.death:.5"),
  r(["death", "muerte", "dying", "mortality", "suicide", "suicidio", "tod"], "thm.death:1 emo.sadness:.6 thm.existential:.5 atm.dark:.4"),
  r(["loneliness", "lonely", "soledad", "solitude", "isolation", "aislamiento", "einsamkeit", "solitaire", "alienation", "alienacion"], "emo.loneliness:1 thm.isolation:1 emo.melancholy:.6 emo.introspection:.5"),
  r(["melancholy", "melancholia", "melancolia", "melancolic", "melanchol", "wistful"], "emo.melancholy:1 atm.melancholic:.9"),
  r(["sadness", "tristeza", "sorrow", "heartbreak", "desamor", "heartbroken", "despair", "desesperacion"], "emo.sadness:1 emo.melancholy:.6"),
  r(["depression", "depresion", "mental illness", "mental health", "salud mental", "anxiety", "ansiedad", "trauma", "ptsd"], "emo.anxiety:.8 emo.sadness:.6 sty.psychological:.6 thm.madness:.4 emo.introspection:.5"),
  r(["madness", "insanity", "locura", "paranoia", "obsession", "obsesion", "schizophren", "esquizofren", "psychosis"], "thm.madness:1 atm.unsettling:.7 emo.anxiety:.7 sty.psychological:.8"),
  r(["hope", "esperanza", "redemption", "redencion", "second chance", "healing", "sanacion"], "emo.hope:1 emo.inspiration:.5"),
  r(["friendship", "amistad", "friends", "amigos", "freundschaft"], "thm.friendship:1 emo.happiness:.3 atm.cozy:.3"),
  r(["love", "amor", "liebe", "lovers", "amantes", "first love", "primer amor", "unrequited", "infidelity", "infidelidad", "marriage", "matrimonio"], "thm.love:1 emo.romance:.8"),
  r(["sexuality", "sexualidad", "desire", "deseo", "erotic", "erotico"], "thm.sexuality:1 emo.romance:.4 atm.intimate:.5"),
  r(["freedom", "libertad", "rebellion", "rebelion", "escape", "fuga", "liberation"], "thm.freedom:1 emo.hope:.4 emo.euphoria:.3"),
  r(["power", "poder", "corruption", "corrupcion", "politics", "politica", "politic", "totalitarian", "dictatorship", "dictadura", "government"], "thm.power:1 thm.society:.7 emo.tension:.4"),
  r(["society", "sociedad", "social", "social issues", "racism", "racismo", "inequality", "desigualdad", "immigration", "inmigracion", "class", "clase social", "poverty", "pobreza", "working class"], "thm.society:1 thm.class:.6"),
  r(["violence", "violencia", "revenge", "venganza", "murder", "asesinato", "serial killer", "killing", "mord"], "thm.violence:1 atm.dark:.6 emo.tension:.7"),
  r(["religion", "faith", "fe", "god", "dios", "spirituality", "espiritualidad", "spiritual", "church", "iglesia", "buddhism", "budismo"], "thm.faith:1 atm.contemplative:.5 thm.existential:.4"),
  r(["nature", "naturaleza", "wilderness", "forest", "bosque", "sea", "ocean", "mar", "mountains", "montana", "animals", "animales", "rural", "countryside", "campo"], "thm.nature:1 atm.pastoral:.8 emo.tranquility:.5 atm.contemplative:.4"),
  r(["technology", "tecnologia", "artificial intelligence", "inteligencia artificial", "robots", "robot", "computers", "internet", "virtual reality", "realidad virtual", "android", "androide"], "thm.technology:1 emo.uncertainty:.4"),
  r(["time travel", "viaje en el tiempo", "time loop", "bucle temporal", "time", "tiempo"], "thm.time:1 frm.nonlinear:.5 emo.wonder:.3"),
  r(["journey", "viaje", "travel", "road trip", "road movie", "voyage", "quest", "odyssey", "odisea", "reise"], "thm.journey:1 thm.freedom:.4 atm.epic:.3"),
  r(["art", "arte", "artist", "artista", "painter", "pintor", "musician", "musico", "writer", "escritor", "filmmaking", "cine", "creativity", "creatividad", "theater", "teatro", "theaterwissenschaft"], "thm.art:1 sty.artistic:.4"),
  r(["home", "hogar", "homecoming", "small town", "pueblo", "hometown"], "thm.home:1 atm.cozy:.4 emo.nostalgia:.4"),
  r(["youth", "juventud", "young men", "young women", "jovenes", "adolescence", "adolescencia", "teenagers"], "thm.youth:1 thm.growing-up:.6"),
  r(["city", "ciudad", "urban", "metropolis", "los angeles", "new york", "nueva york", "tokyo", "tokio", "paris", "london", "londres", "city life"], "atm.urban:1"),
  r(["night", "noche", "nocturnal", "nocturno", "midnight", "medianoche"], "atm.nocturnal:1"),
  r(["hollywood", "fame", "fama", "celebrity", "stardom", "show business"], "thm.art:.5 thm.identity:.5 emo.nostalgia:.3 atm.cinematic:.6 thm.power:.3"),
  r(["american dream", "sueno americano"], "thm.society:.6 thm.identity:.5 emo.nostalgia:.4 emo.melancholy:.4"),
  r(["secret", "secrets", "secreto", "secretos", "conspiracy", "conspiracion", "disappearance", "desaparicion", "missing person", "small-town secrets", "cover-up"], "emo.mystery:.9 atm.mysterious:.8 frm.investigation:.6 emo.tension:.5"),
  r(["investigation", "investigacion", "fbi", "police", "policia", "detective story", "inspector"], "frm.investigation:1 thm.crime:.5 emo.mystery:.5"),
  r(["japan", "japon", "japanese fiction", "japan, fiction", "japanese"], "emo.introspection:.2 atm.contemplative:.2", false),

  /* ------------------------------ descriptive words (mostly from synopses) ------------------------------ */
  r(["haunting", "inquietante", "eerie", "unsettling", "disturbing", "perturbador", "creepy", "uncanny"], "atm.unsettling:1 atm.mysterious:.6 emo.anxiety:.5"),
  r(["dreamlike", "onirico", "oneiric", "hypnotic", "hipnotico", "ethereal", "etereo", "hazy"], "atm.dreamlike:1 atm.surreal:.4"),
  r(["atmospheric", "atmosferico", "moody"], "atm.cinematic:.5 atm.mysterious:.3 atm.contemplative:.3"),
  r(["intimate", "intimo", "intimista", "tender", "tierno", "delicate", "delicado", "quiet", "quieto", "subtle", "sutil"], "atm.intimate:1 emo.tranquility:.3"),
  r(["introspective", "introspectivo", "reflective", "reflexivo", "meditative", "meditativo", "contemplative", "contemplativo"], "emo.introspection:1 atm.contemplative:.8"),
  r(["bittersweet", "agridulce"], "emo.melancholy:.8 emo.nostalgia:.6 emo.hope:.4"),
  r(["uplifting", "inspiring", "inspirador", "inspiradora", "heartwarming", "conmovedor", "life-affirming", "triumph", "triunfo", "overcoming", "superacion"], "emo.inspiration:1 emo.hope:.8 emo.happiness:.4"),
  r(["joyful", "joy", "alegria", "alegre", "cheerful", "feel-good", "happy", "feliz", "fun", "divertido", "lighthearted"], "emo.happiness:1 atm.cozy:.4"),
  r(["euphoric", "euforia", "euforico", "ecstatic", "exhilarating", "party", "fiesta", "celebration", "celebracion"], "emo.euphoria:1 emo.happiness:.6"),
  r(["calm", "calma", "peaceful", "tranquil", "tranquilo", "serene", "sereno", "soothing", "relaxing", "relajante", "gentle"], "emo.tranquility:1 atm.cozy:.4"),
  r(["cozy", "acogedor", "comforting", "warm", "calido", "wholesome"], "atm.cozy:1 emo.tranquility:.5 emo.happiness:.4"),
  r(["tense", "tension", "tenso", "gripping", "nail-biting", "edge-of-your-seat", "claustrophobic", "claustrofobico"], "emo.tension:1 emo.anxiety:.5"),
  r(["anguish", "angustia", "dread", "fear", "miedo", "terror", "panic", "panico"], "emo.anxiety:1 emo.tension:.7 atm.dark:.4"),
  r(["uncertain", "uncertainty", "incertidumbre", "ambiguous", "ambiguo", "ambigua", "enigmatic", "enigmatico", "open ending", "final abierto"], "emo.uncertainty:1 frm.ambiguous:.8 emo.mystery:.5"),
  r(["symbolic", "simbolico", "symbolism", "simbolismo", "allegory", "alegoria", "metaphor", "metafora"], "frm.symbolic:1 sty.artistic:.5 sty.poetic:.4"),
  r(["nonlinear", "non-linear", "no lineal", "fragmented", "fragmentado", "fragmentada", "flashbacks", "flashback", "puzzle"], "frm.nonlinear:1 frm.ambiguous:.4 sty.experimental:.3"),
  r(["twist", "giro", "plot twist", "unreliable narrator", "narrador no fiable"], "frm.twist:1 emo.mystery:.5 emo.uncertainty:.5"),
  r(["slow-burn", "slow burn", "slow-paced", "pausado", "lento", "lenta"], "frm.slow-burn:1 atm.contemplative:.5"),
  r(["fast-paced", "frenetic", "frenetico", "frenetica", "relentless", "trepidante"], "frm.fast-paced:1 emo.tension:.4 atm.chaotic:.4"),
  r(["chaotic", "caotico", "caotica", "chaos", "caos", "frenzy", "mayhem"], "atm.chaotic:1 emo.anxiety:.4"),
  r(["minimalist", "minimalista", "sparse", "austere", "austero", "stripped-down"], "atm.minimalist:1 frm.sparse:.6"),
  r(["epic", "epico", "grandiose", "sweeping", "monumental"], "atm.epic:1 frm.epic-scale:.6"),
  r(["mysterious", "misterioso", "misteriosa", "mysterieux", "cryptic", "cripticos", "enigma"], "atm.mysterious:1 emo.mystery:.8"),
  r(["dark", "oscuro", "oscura", "bleak", "sombrio", "sombria", "grim", "lugubre"], "atm.dark:1"),
  r(["lonely", "solitario", "solitaria", "outsider", "misfit", "marginado"], "emo.loneliness:.9 thm.isolation:.7 thm.identity:.3"),
  r(["wonder", "asombro", "magical", "magico", "enchanting", "whimsical", "fantastical"], "emo.wonder:1 atm.fantastic:.5"),
  r(["angry", "anger", "ira", "rage", "rabia", "furious", "furia"], "emo.anger:1 emo.tension:.5"),
  r(["cinematic", "cinematografico", "cinematografica", "widescreen", "lush"], "atm.cinematic:1"),
  r(["poetic", "poetico", "poetica", "lyrical", "lirico", "lirica"], "sty.poetic:1 frm.lyrical:.5"),
  r(["experimental", "unconventional", "poco convencional", "innovative", "innovador", "groundbreaking", "rompedor"], "sty.experimental:1 sty.avant-garde:.4"),
  r(["cult film", "cult classic", "de culto", "culto"], "sty.alternative:.7 sty.independent:.4"),
  r(["vintage", "retro", "throwback"], "sty.retro:1 emo.nostalgia:.6"),
  r(["ensemble", "coral", "intertwined", "entrelazadas", "multiple storylines"], "frm.ensemble:1"),
  r(["character study", "estudio de personaje", "portrait", "retrato"], "frm.character-driven:1 emo.introspection:.5"),
];

/** Musical tempo/energy from Deezer audio metadata (verified numeric data). */
export function soundFromNumbers(meta: Record<string, unknown> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  const bpm = Number(meta?.bpm);
  if (bpm > 30 && bpm < 260) {
    // Fast readings are skipped: Deezer often reports double time for slow songs (78 → 157 BPM).
    if (bpm < 85) out["frm.slow-tempo"] = 0.6;
    else if (bpm <= 125) out["frm.mid-tempo"] = 0.4;
  }
  return out;
}
