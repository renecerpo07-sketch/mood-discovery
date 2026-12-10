import "server-only";
import { getUser } from "@/lib/supabase/server";
import { buildProfile, FAVORITE_WEIGHT, RATING_WEIGHT, WATCHLIST_WEIGHT, type Signal, type TasteProfile } from "@/lib/recommendations/profile";
import { MOOD_BY_ID } from "@/lib/recommendations/moods";
import type { Theme } from "@/lib/recommendations/taxonomy";
import { fromSnapshot, type FavoriteRow, type RatingRow, type PreferencesRow } from "./repo";
import { semanticsFor } from "@/lib/semantics/engine";
import { buildSemanticTaste, type FeedbackAction, ACTION_WEIGHT, type TasteSignal } from "@/lib/semantics/taste";

export interface FeedbackRow {
  item_ref: string;
  action: FeedbackAction;
  aspects_liked: string[] | null;
  aspects_disliked: string[] | null;
  vector: Record<string, number> | null;
  creators: string[] | null;
  created_at: string;
}

/** How many saved / rated works are analyzed to build the semantic taste (cost control). */
const SEM_SIGNAL_CAP = 60;

export interface TasteContext {
  signedIn: boolean;
  profile: TasteProfile | null;
  /** Refs never to recommend again: saved items and items rated "No es para mí". */
  saved: string[];
  disliked: string[];
  /** Refs marked "Ya lo conozco" or "No es para mí" in the feedback menu. */
  dismissed: string[];
  serendipity: number;
}

/** Loads the signed-in user's signals and builds the taste profile (server only). */
export async function getTasteContext(): Promise<TasteContext> {
  const session = await getUser();
  if (!session) return { signedIn: false, profile: null, saved: [], disliked: [], dismissed: [], serendipity: 0.15 };
  const sb = session.supabase;
  const [fav, rat, prefs, moods, settings, fb] = await Promise.all([
    sb.from("favorite_items").select("*").limit(1000),
    sb.from("ratings").select("*").limit(1000),
    sb.from("user_preferences").select("categories, genres, themes, languages").maybeSingle(),
    sb.from("mood_preferences").select("mood, is_favorite, times_selected"),
    // "*" so this keeps working before the personalize column exists
    sb.from("user_discovery_settings").select("*").maybeSingle(),
    // Missing table (migration not applied yet) → error → treated as no feedback.
    sb.from("recommendation_feedback").select("item_ref, action, aspects_liked, aspects_disliked, vector, creators, created_at").order("created_at", { ascending: false }).limit(500),
  ]);
  const feedback = (fb.error ? [] : (fb.data ?? [])) as FeedbackRow[];
  const favorites = (fav.data ?? []) as FavoriteRow[];
  const ratings = (rat.data ?? []) as RatingRow[];
  const p = prefs.data as PreferencesRow | null;

  const signals: Signal[] = [
    ...favorites.map((f) => ({ item: fromSnapshot(f), weight: f.list === "favorite" ? FAVORITE_WEIGHT : WATCHLIST_WEIGHT })),
    ...ratings.map((r) => ({ item: fromSnapshot(r), weight: RATING_WEIGHT[r.value] })),
  ];
  const moodThemes = ((moods.data ?? []) as { mood: keyof typeof MOOD_BY_ID; is_favorite: boolean; times_selected: number }[])
    .filter((m) => m.is_favorite || m.times_selected > 2)
    .flatMap((m) => MOOD_BY_ID[m.mood]?.themes.slice(0, 2) ?? []);

  const profile = buildProfile(signals, {
    themes: [...((p?.themes ?? []) as Theme[]), ...moodThemes],
    genres: p?.genres ?? [],
    categories: p?.categories ?? [],
  });
  profile.sem = await semanticTaste(favorites, ratings, feedback);
  const hide = (settings.data as { hide_disliked?: boolean } | null)?.hide_disliked ?? true;
  const personalize = (settings.data as { personalize?: boolean } | null)?.personalize ?? true;
  return {
    signedIn: true,
    // Personalisation off: recommendations ignore the stored taste profile.
    profile: personalize ? profile : null,
    saved: favorites.map((f) => f.item_ref),
    disliked: hide ? ratings.filter((r) => r.value === "dislike").map((r) => r.item_ref) : [],
    dismissed: feedback.filter((f) => f.action === "known" || f.action === "not_for_me").map((f) => f.item_ref),
    serendipity: Number((settings.data as { serendipity?: number } | null)?.serendipity ?? 0.15),
  };
}

/**
 * Semantic taste: saved and rated works are analyzed from their stored metadata (+ verified
 * Wikidata tags); feedback rows carry the vector the recommendation was shown with.
 * Recent signals weigh more (half-life in lib/semantics/taste).
 */
async function semanticTaste(favorites: FavoriteRow[], ratings: RatingRow[], feedback: FeedbackRow[]) {
  const recent = [
    ...favorites.map((f) => ({ item: fromSnapshot(f), weight: f.list === "favorite" ? 2 : 0.75, at: f.created_at })),
    ...ratings.map((r) => ({ item: fromSnapshot(r), weight: r.value === "love" ? 3 : r.value === "like" ? 1.5 : -2, at: r.updated_at })),
  ]
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, SEM_SIGNAL_CAP);
  const sem = recent.length ? await semanticsFor(recent.map((r) => r.item)).catch(() => new Map()) : new Map();
  const signals: TasteSignal[] = recent.flatMap((r) => {
    const s = sem.get(r.item.ref);
    return s ? [{ vector: s.v, weight: r.weight, at: r.at, creators: r.item.creators }] : [];
  });
  for (const f of feedback) {
    if (!f.vector) continue;
    signals.push({ vector: f.vector, weight: ACTION_WEIGHT[f.action] ?? 0, at: f.created_at, liked: f.aspects_liked ?? [], disliked: f.aspects_disliked ?? [], creators: f.creators ?? [] });
  }
  const recentDifferent = feedback.filter((f) => f.action === "different" && Date.now() - new Date(f.created_at).getTime() < 14 * 86_400_000).length;
  return signals.length ? buildSemanticTaste(signals, recentDifferent) : null;
}
