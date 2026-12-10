/**
 * MOOD semantic vocabulary.
 *
 * Every work is described as a sparse vector over these dimensions. Dimension ids are
 * `<facet>.<name>`; their display names live in the `sem` dictionary (`sem.<facet>.<name>`).
 *
 * Facets map onto the similarity weights:
 *  - emo  emotions and sensations                (emotional & sensory similarity)
 *  - atm  atmosphere and aesthetics              (atmosphere & aesthetics)
 *  - thm  themes and meaning                     (themes & meaning)
 *  - sty  artistic / creative style              (style)
 *  - frm  narrative form (screen, books) or sound & composition (music)  (narrative / composition)
 *  - exp  experiences: INFERRED from the facets above, never read from metadata directly.
 */

export const FACETS = ["emo", "atm", "thm", "sty", "frm"] as const;
export type Facet = (typeof FACETS)[number];

export const EMOTIONS = [
  "nostalgia", "melancholy", "happiness", "sadness", "euphoria", "tranquility", "loneliness", "hope",
  "anxiety", "mystery", "romance", "introspection", "inspiration", "uncertainty", "tension", "anger", "wonder", "humor",
] as const;

export const ATMOSPHERES = [
  "dark", "dreamlike", "cinematic", "intimate", "surreal", "minimalist", "melancholic", "chaotic", "cozy",
  "mysterious", "contemplative", "dystopian", "fantastic", "nocturnal", "epic", "urban", "pastoral", "unsettling",
] as const;

export const THEMES = [
  "identity", "love", "loss", "death", "memory", "family", "friendship", "growing-up", "isolation", "freedom",
  "power", "society", "violence", "crime", "war", "faith", "nature", "technology", "dreams-reality", "journey",
  "art", "time", "sexuality", "class", "madness", "existential", "youth", "home",
] as const;

export const STYLES = [
  "experimental", "alternative", "independent", "commercial", "avant-garde", "classic", "contemporary",
  "artistic", "psychological", "poetic", "retro", "lo-fi", "baroque", "raw",
] as const;

/** Narrative form — films, series and books. */
export const NARRATIVE = [
  "character-driven", "plot-driven", "nonlinear", "slow-burn", "fast-paced", "ensemble", "episodic", "symbolic",
  "ambiguous", "twist", "first-person", "investigation", "epic-scale", "dialogue-driven", "satirical", "genre-bending",
] as const;

/** Sound & composition — music. */
export const SOUND = [
  "acoustic", "electronic", "orchestral", "guitar", "piano", "synth", "vocal-focus", "lush-production",
  "sparse", "slow-tempo", "mid-tempo", "fast-tempo", "high-energy", "low-energy", "danceable", "reverb", "rhythmic", "lyrical",
] as const;

export const EXPERIENCES = ["reflect", "unwind", "identify", "remember", "tension", "inspire", "perspectives", "intense"] as const;

export type Dim = `emo.${(typeof EMOTIONS)[number]}` | `atm.${(typeof ATMOSPHERES)[number]}` | `thm.${(typeof THEMES)[number]}` | `sty.${(typeof STYLES)[number]}` | `frm.${(typeof NARRATIVE)[number] | (typeof SOUND)[number]}`;
export type Experience = (typeof EXPERIENCES)[number];

export const DIMS: Record<Facet, readonly string[]> = {
  emo: EMOTIONS,
  atm: ATMOSPHERES,
  thm: THEMES,
  sty: STYLES,
  frm: [...NARRATIVE, ...SOUND],
};

export const ALL_DIMS: Dim[] = FACETS.flatMap((f) => DIMS[f].map((d) => `${f}.${d}` as Dim));

export const facetOf = (d: string) => d.slice(0, 3) as Facet;
export const isSoundDim = (d: string) => d.startsWith("frm.") && (SOUND as readonly string[]).includes(d.slice(4));

/** Dictionary key for a dimension or an experience. */
export const dimKey = (d: string) => `sem.${d}`;
export const experienceKey = (e: Experience) => `sem.exp.${e}`;
