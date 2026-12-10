import "server-only";
import { getUser } from "@/lib/supabase/server";
import { buildProfile, FAVORITE_WEIGHT, RATING_WEIGHT, WATCHLIST_WEIGHT, type Signal, type TasteProfile } from "@/lib/recommendations/profile";
import { MOOD_BY_ID } from "@/lib/recommendations/moods";
import type { Theme } from "@/lib/recommendations/taxonomy";
import { fromSnapshot, type FavoriteRow, type RatingRow, type PreferencesRow } from "./repo";

export interface TasteContext {
  signedIn: boolean;
  profile: TasteProfile | null;
  /** Refs never to recommend again: saved items and items rated "No es para mí". */
  saved: string[];
  disliked: string[];
  serendipity: number;
}

/** Loads the signed-in user's signals and builds the taste profile (server only). */
export async function getTasteContext(): Promise<TasteContext> {
  const session = await getUser();
  if (!session) return { signedIn: false, profile: null, saved: [], disliked: [], serendipity: 0.15 };
  const sb = session.supabase;
  const [fav, rat, prefs, moods, settings] = await Promise.all([
    sb.from("favorite_items").select("*").limit(1000),
    sb.from("ratings").select("*").limit(1000),
    sb.from("user_preferences").select("categories, genres, themes, languages").maybeSingle(),
    sb.from("mood_preferences").select("mood, is_favorite, times_selected"),
    // "*" so this keeps working before the personalize column exists
    sb.from("user_discovery_settings").select("*").maybeSingle(),
  ]);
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
  const hide = (settings.data as { hide_disliked?: boolean } | null)?.hide_disliked ?? true;
  const personalize = (settings.data as { personalize?: boolean } | null)?.personalize ?? true;
  return {
    signedIn: true,
    // Personalisation off: recommendations ignore the stored taste profile.
    profile: personalize ? profile : null,
    saved: favorites.map((f) => f.item_ref),
    disliked: hide ? ratings.filter((r) => r.value === "dislike").map((r) => r.item_ref) : [],
    serendipity: Number((settings.data as { serendipity?: number } | null)?.serendipity ?? 0.15),
  };
}
