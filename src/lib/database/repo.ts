/**
 * Data-access layer. Works with any Supabase client (browser or server);
 * Row Level Security guarantees each user only touches their own rows.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, ContentItem, ContentKind, Provider, RatingValue, Tier } from "@/types/content";
import type { MoodId } from "@/lib/recommendations/moods";

export interface Snapshot {
  item_ref: string;
  provider: Provider;
  kind: ContentKind;
  category: Category;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  year: number | null;
  genres: string[];
  creators: string[];
}

export interface FavoriteRow extends Snapshot {
  id: string;
  list: ListKind;
  keywords: string[];
  language: string | null;
  created_at: string;
}
export interface RatingRow extends Snapshot {
  id: string;
  value: RatingValue;
  keywords: string[];
  language: string | null;
  updated_at: string;
}
export interface CollectionRow {
  id: string;
  name: string;
  description: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  collection_items?: { count: number }[];
}
export interface CollectionItemRow extends Snapshot {
  id: string;
  collection_id: string;
  note: string | null;
  position: number;
  created_at: string;
}
export interface HistoryRow {
  id: string;
  item_ref: string;
  category: Category;
  title: string;
  image_url: string | null;
  source: string;
  tier: Tier | null;
  score: number | null;
  explanation: string | null;
  created_at: string;
}

export type ListKind = "favorite" | "watchlist" | "completed";

const https = (u?: string | null) => (u && u.startsWith("https://") ? u : null);

export function snapshot(item: ContentItem): Snapshot {
  return {
    item_ref: item.ref,
    provider: item.provider,
    kind: item.kind,
    category: item.category,
    title: item.title.slice(0, 400),
    subtitle: item.subtitle?.slice(0, 400) ?? null,
    image_url: https(item.image),
    year: item.year ?? null,
    genres: item.genres.slice(0, 20),
    creators: item.creators.slice(0, 10),
  };
}

/** Rebuild a minimal ContentItem from a stored snapshot (for cards and profile building). */
export function fromSnapshot(s: Snapshot & { keywords?: string[]; language?: string | null }): ContentItem {
  return {
    ref: s.item_ref,
    provider: s.provider,
    kind: s.kind,
    category: s.category,
    providerId: s.item_ref.split(":").slice(2).join(":"),
    title: s.title,
    subtitle: s.subtitle,
    image: s.image_url,
    year: s.year,
    genres: s.genres ?? [],
    keywords: s.keywords ?? [],
    creators: s.creators ?? [],
    language: s.language ?? null,
  };
}

async function uid(sb: SupabaseClient) {
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("Necesitas iniciar sesión");
  return data.user.id;
}

function check<T>(res: { data: T; error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/* ---------- favorites & watchlist ---------- */
export async function listFavorites(sb: SupabaseClient, list?: ListKind) {
  let q = sb.from("favorite_items").select("*").order("created_at", { ascending: false }).limit(1000);
  if (list) q = q.eq("list", list);
  return check(await q) as FavoriteRow[];
}

export async function addFavorite(sb: SupabaseClient, item: ContentItem, list: ListKind = "favorite") {
  const user_id = await uid(sb);
  return check(
    await sb
      .from("favorite_items")
      .upsert({ ...snapshot(item), keywords: item.keywords.slice(0, 20), language: item.language ?? null, list, user_id }, { onConflict: "user_id,item_ref,list" })
      .select()
      .single(),
  ) as FavoriteRow;
}

export async function removeFavorite(sb: SupabaseClient, ref: string, list: ListKind = "favorite") {
  check(await sb.from("favorite_items").delete().eq("item_ref", ref).eq("list", list));
}

/* ---------- ratings ---------- */
export async function listRatings(sb: SupabaseClient) {
  return check(await sb.from("ratings").select("*").order("updated_at", { ascending: false }).limit(1000)) as RatingRow[];
}

export async function rate(sb: SupabaseClient, item: ContentItem, value: RatingValue) {
  const user_id = await uid(sb);
  return check(
    await sb
      .from("ratings")
      .upsert({ ...snapshot(item), keywords: item.keywords.slice(0, 20), language: item.language ?? null, value, user_id }, { onConflict: "user_id,item_ref" })
      .select()
      .single(),
  ) as RatingRow;
}

export async function clearRating(sb: SupabaseClient, ref: string) {
  check(await sb.from("ratings").delete().eq("item_ref", ref));
}

/* ---------- collections ---------- */
export async function listCollections(sb: SupabaseClient) {
  return check(await sb.from("collections").select("*, collection_items(count)").order("position").order("created_at", { ascending: false })) as CollectionRow[];
}

export async function getCollection(sb: SupabaseClient, id: string) {
  const col = check(await sb.from("collections").select("*").eq("id", id).maybeSingle()) as CollectionRow | null;
  if (!col) return null;
  const items = check(await sb.from("collection_items").select("*").eq("collection_id", id).order("position").order("created_at")) as CollectionItemRow[];
  return { ...col, items };
}

export async function createCollection(sb: SupabaseClient, name: string, description?: string) {
  const user_id = await uid(sb);
  return check(await sb.from("collections").insert({ name, description: description || null, user_id }).select().single()) as CollectionRow;
}

export async function updateCollection(sb: SupabaseClient, id: string, patch: { name?: string; description?: string | null; position?: number }) {
  return check(await sb.from("collections").update(patch).eq("id", id).select().single()) as CollectionRow;
}

export async function deleteCollection(sb: SupabaseClient, id: string) {
  check(await sb.from("collections").delete().eq("id", id));
}

export async function addToCollection(sb: SupabaseClient, collectionId: string, item: ContentItem) {
  const user_id = await uid(sb);
  return check(
    await sb
      .from("collection_items")
      .upsert({ ...snapshot(item), collection_id: collectionId, user_id }, { onConflict: "collection_id,item_ref" })
      .select()
      .single(),
  ) as CollectionItemRow;
}

export async function removeFromCollection(sb: SupabaseClient, collectionItemId: string) {
  check(await sb.from("collection_items").delete().eq("id", collectionItemId));
}

export async function moveCollectionItem(sb: SupabaseClient, id: string, position: number) {
  check(await sb.from("collection_items").update({ position }).eq("id", id));
}

/* ---------- history ---------- */
export async function logSearch(sb: SupabaseClient, query: string, category: string) {
  const user_id = await uid(sb);
  const { data: settings } = await sb.from("user_discovery_settings").select("save_search_history").maybeSingle();
  if (settings && settings.save_search_history === false) return; // user opted out
  await sb.from("search_history").insert({ query: query.slice(0, 200), category, user_id });
}

export async function listSearches(sb: SupabaseClient, limit = 12) {
  return check(await sb.from("search_history").select("id, query, category, created_at").order("created_at", { ascending: false }).limit(limit)) as {
    id: string; query: string; category: string; created_at: string;
  }[];
}

export async function clearSearches(sb: SupabaseClient) {
  const user_id = await uid(sb);
  check(await sb.from("search_history").delete().eq("user_id", user_id));
}

export async function logRecommendation(
  sb: SupabaseClient,
  rec: { item: ContentItem; tier?: Tier; score?: number; explanation?: string },
  source: "similar" | "cross" | "mood" | "surprise" | "for-you" | "match" | "search",
) {
  const user_id = await uid(sb);
  await sb.from("recommendation_history").insert({
    user_id,
    item_ref: rec.item.ref,
    category: rec.item.category,
    title: rec.item.title.slice(0, 400),
    image_url: https(rec.item.image),
    source,
    tier: rec.tier ?? null,
    score: rec.score ?? null,
    explanation: rec.explanation?.slice(0, 600) ?? null,
  });
}

export async function listRecommendationHistory(sb: SupabaseClient, limit = 30) {
  return check(await sb.from("recommendation_history").select("*").order("created_at", { ascending: false }).limit(limit)) as HistoryRow[];
}

/* ---------- profile, preferences, moods, settings ---------- */
export interface ProfileRow { id: string; display_name: string | null; username: string | null; avatar_url: string | null; bio: string | null; onboarding_completed: boolean }
export interface PreferencesRow { categories: Category[]; genres: string[]; themes: string[]; languages: string[] }
export interface DiscoverySettingsRow { content_languages: string[]; region: string; serendipity: number; hide_disliked: boolean; save_search_history: boolean; personalize?: boolean }

export async function getProfile(sb: SupabaseClient) {
  const id = await uid(sb);
  return check(await sb.from("profiles").select("id, display_name, username, avatar_url, bio, onboarding_completed").eq("id", id).maybeSingle()) as ProfileRow | null;
}

export async function upsertProfile(sb: SupabaseClient, patch: Partial<Omit<ProfileRow, "id">>) {
  const id = await uid(sb);
  return check(await sb.from("profiles").upsert({ id, ...patch }).select().single()) as ProfileRow;
}

export async function getPreferences(sb: SupabaseClient) {
  return check(await sb.from("user_preferences").select("categories, genres, themes, languages").maybeSingle()) as PreferencesRow | null;
}

export async function savePreferences(sb: SupabaseClient, prefs: Partial<PreferencesRow>) {
  const user_id = await uid(sb);
  check(await sb.from("user_preferences").upsert({ user_id, ...prefs }));
}

export async function listMoodPreferences(sb: SupabaseClient) {
  return check(await sb.from("mood_preferences").select("mood, is_favorite, times_selected, last_selected_at")) as {
    mood: MoodId; is_favorite: boolean; times_selected: number; last_selected_at: string | null;
  }[];
}

export async function setFavoriteMoods(sb: SupabaseClient, moods: MoodId[]) {
  const user_id = await uid(sb);
  const existing = await listMoodPreferences(sb);
  const all = new Set<MoodId>([...existing.map((m) => m.mood), ...moods]);
  const rows = [...all].map((mood) => ({ user_id, mood, is_favorite: moods.includes(mood), times_selected: existing.find((e) => e.mood === mood)?.times_selected ?? 0 }));
  if (rows.length) check(await sb.from("mood_preferences").upsert(rows, { onConflict: "user_id,mood" }));
}

export async function trackMood(sb: SupabaseClient, mood: MoodId) {
  const user_id = await uid(sb);
  const existing = (await listMoodPreferences(sb)).find((m) => m.mood === mood);
  check(
    await sb.from("mood_preferences").upsert(
      { user_id, mood, is_favorite: existing?.is_favorite ?? false, times_selected: (existing?.times_selected ?? 0) + 1, last_selected_at: new Date().toISOString() },
      { onConflict: "user_id,mood" },
    ),
  );
  // History is an append-only log; a missing table (migration not applied yet) must not break mood selection.
  await sb.from("mood_history").insert({ user_id, mood });
}

export async function getDiscoverySettings(sb: SupabaseClient) {
  return check(await sb.from("user_discovery_settings").select("content_languages, region, serendipity, hide_disliked, save_search_history").maybeSingle()) as DiscoverySettingsRow | null;
}

export async function saveDiscoverySettings(sb: SupabaseClient, patch: Partial<DiscoverySettingsRow>) {
  const user_id = await uid(sb);
  check(await sb.from("user_discovery_settings").upsert({ user_id, ...patch }));
}

/* ------------------------------------------------------------------ */
/* Account                                                             */
/* ------------------------------------------------------------------ */

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/** Uploads to the private-per-user folder of the public "avatars" bucket and returns the public URL. */
export async function uploadAvatar(sb: SupabaseClient, file: File) {
  if (!AVATAR_TYPES.includes(file.type)) throw new Error("Formato no admitido (usa PNG, JPG, WebP o GIF).");
  if (file.size > AVATAR_MAX_BYTES) throw new Error("La imagen supera 2 MB.");
  const id = await uid(sb);
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${id}/avatar-${Date.now()}.${ext}`;
  const { error } = await sb.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
  if (error) throw new Error(error.message);
  const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  await upsertProfile(sb, { avatar_url: url });
  await sb.auth.updateUser({ data: { avatar_url: url } });
  return url;
}

export async function isUsernameAvailable(sb: SupabaseClient, username: string) {
  // The RPC ignores the caller's own row, so keeping your current username counts as available.
  const { data, error } = await sb.rpc("username_available", { candidate: username });
  if (error) throw new Error(error.message);
  return Boolean(data);
}

/** Deletes the auth user and, via ON DELETE CASCADE, every row the user owns. */
export async function deleteMyAccount(sb: SupabaseClient) {
  const id = await uid(sb);
  // Remove uploaded avatars first (best effort): SQL cannot delete Storage objects directly.
  const { data: files } = await sb.storage.from("avatars").list(id);
  if (files?.length) await sb.storage.from("avatars").remove(files.map((f) => `${id}/${f.name}`));
  const { error } = await sb.rpc("delete_my_account");
  if (error) throw new Error(error.message);
}

/* ---------- Visual inspiration ---------- */

export interface SavedImageRow {
  id: string;
  provider: "pexels" | "openverse";
  external_id: string;
  image_url: string;
  thumb_url: string | null;
  page_url: string | null;
  alt: string | null;
  photographer: string | null;
  photographer_url: string | null;
  license: string | null;
  aesthetic: string | null;
  avg_color: string | null;
  width: number | null;
  height: number | null;
  collection_id: string | null;
  created_at: string;
}

export type NewSavedImage = Omit<SavedImageRow, "id" | "created_at" | "collection_id"> & { collection_id?: string | null };

export async function listSavedImages(sb: SupabaseClient) {
  const { data, error } = await sb.from("saved_images").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  return data as SavedImageRow[];
}

export async function saveImage(sb: SupabaseClient, img: NewSavedImage) {
  const { data: u } = await sb.auth.getUser();
  if (!u.user) throw new Error("not_signed_in");
  const { data, error } = await sb
    .from("saved_images")
    .upsert({ ...img, user_id: u.user.id }, { onConflict: "user_id,provider,external_id" })
    .select("*")
    .single();
  if (error) throw error;
  return data as SavedImageRow;
}

export async function removeSavedImage(sb: SupabaseClient, id: string) {
  const { error } = await sb.from("saved_images").delete().eq("id", id);
  if (error) throw error;
}

export async function fileSavedImage(sb: SupabaseClient, id: string, collectionId: string | null) {
  const { error } = await sb.from("saved_images").update({ collection_id: collectionId }).eq("id", id);
  if (error) throw error;
}

export interface VisualPrefs { colors?: string[]; aesthetics?: string[]; categories?: string[] }

export async function getVisualPrefs(sb: SupabaseClient): Promise<VisualPrefs> {
  const { data } = await sb.from("user_preferences").select("visual").maybeSingle();
  return ((data as { visual?: VisualPrefs } | null)?.visual ?? {}) as VisualPrefs;
}

export async function saveVisualPrefs(sb: SupabaseClient, visual: VisualPrefs) {
  const { data: u } = await sb.auth.getUser();
  if (!u.user) throw new Error("not_signed_in");
  const { error } = await sb.from("user_preferences").upsert({ user_id: u.user.id, visual }, { onConflict: "user_id" });
  if (error) throw error;
}
