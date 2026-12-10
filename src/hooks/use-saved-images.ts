"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { listSavedImages, removeSavedImage, saveImage, type NewSavedImage, type SavedImageRow } from "@/lib/database/repo";
import { useLibrary } from "@/components/providers/library-provider";
import { useT } from "@/i18n/client";

/** Saved inspiration images of the signed-in user (RLS keeps each account's images private). */
type State = { owner: string | null; items: SavedImageRow[]; loaded: boolean; error: boolean };
let state: State = { owner: null, items: [], loaded: false, error: false };
const subs = new Set<() => void>();
const emit = (s: Partial<State>) => {
  state = { ...state, ...s };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const EMPTY: State = { owner: null, items: [], loaded: false, error: false };

export function useSavedImages() {
  const { user, configured } = useLibrary();
  const t = useT();
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !user) {
      if (state.owner) emit({ owner: null, items: [], loaded: false });
      return;
    }
    if (state.owner === user.id && state.loaded) return;
    emit({ owner: user.id, items: [], loaded: false, error: false });
    listSavedImages(sb)
      .then((items) => emit({ items, loaded: true }))
      .catch(() => emit({ loaded: true, error: true })); // table missing until the migration runs
  }, [user]);

  const key = (provider: string, id: string) => `${provider}:${id}`;
  const savedKey = new Map(s.items.map((i) => [key(i.provider, i.external_id), i]));

  const toggle = useCallback(
    async (img: NewSavedImage) => {
      const sb = getBrowserSupabase();
      if (!configured || !sb) return void toast.error(t("common.toast.accountsOff"));
      if (!user) return void toast(t("common.toast.signInToSave"), { action: { label: t("common.actions.signIn"), onClick: () => (location.href = `/login?next=${encodeURIComponent(location.pathname)}`) } });
      const existing = state.items.find((i) => i.provider === img.provider && i.external_id === img.external_id);
      try {
        if (existing) {
          emit({ items: state.items.filter((i) => i.id !== existing.id) });
          await removeSavedImage(sb, existing.id);
          toast(t("common.toast.removed"));
        } else {
          const row = await saveImage(sb, img);
          emit({ items: [row, ...state.items.filter((i) => i.id !== row.id)] });
          toast.success(t("common.toast.saved"));
        }
      } catch {
        toast.error(t("common.toast.error"));
        const sb2 = getBrowserSupabase();
        if (sb2) listSavedImages(sb2).then((items) => emit({ items })).catch(() => {});
      }
    },
    [configured, user, t],
  );

  const remove = useCallback(async (id: string) => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    emit({ items: state.items.filter((i) => i.id !== id) });
    await removeSavedImage(sb, id).catch(() => toast.error(t("common.toast.error")));
  }, [t]);

  return { items: s.items, loaded: s.loaded, error: s.error, isSaved: (provider: string, id: string) => savedKey.has(key(provider, id)), toggle, remove };
}
