"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";
import * as repo from "@/lib/database/repo";
import type { ContentItem, RatingValue } from "@/types/content";

interface LibraryState {
  ready: boolean;
  configured: boolean;
  user: User | null;
  favorites: Map<string, repo.FavoriteRow>;
  watchlist: Map<string, repo.FavoriteRow>;
  completed: Map<string, repo.FavoriteRow>;
  ratings: Map<string, repo.RatingRow>;
  collections: repo.CollectionRow[];
  toggleFavorite: (item: ContentItem, list?: repo.ListKind) => Promise<void>;
  setRating: (item: ContentItem, value: RatingValue | null) => Promise<void>;
  refreshCollections: () => Promise<void>;
  reload: () => Promise<void>;
  createCollection: (name: string, description?: string) => Promise<repo.CollectionRow | null>;
  addToCollection: (collectionId: string, item: ContentItem) => Promise<void>;
  requireAuth: () => boolean;
}

const Ctx = createContext<LibraryState | null>(null);

const LOGIN_HINT = "Crea una cuenta o inicia sesión para guardar tu universo.";

const LIST_COPY: Record<repo.ListKind, { added: string; removed: string }> = {
  favorite: { added: "Guardado en favoritos", removed: "Quitado de favoritos" },
  watchlist: { added: "Añadido a tu lista pendiente", removed: "Quitado de pendientes" },
  completed: { added: "Marcado como completado", removed: "Ya no está marcado como completado" },
};

export function LibraryProvider({ children }: { children: ReactNode }) {
  const sb = getBrowserSupabase();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!sb);
  const [favorites, setFavorites] = useState(new Map<string, repo.FavoriteRow>());
  const [watchlist, setWatchlist] = useState(new Map<string, repo.FavoriteRow>());
  const [completed, setCompleted] = useState(new Map<string, repo.FavoriteRow>());
  const [ratings, setRatings] = useState(new Map<string, repo.RatingRow>());
  const [collections, setCollections] = useState<repo.CollectionRow[]>([]);

  // Each account switch bumps the generation; responses from an older generation are discarded,
  // so a slow request for user A can never fill the library after user B signed in.
  const generation = useRef(0);

  const load = useCallback(async () => {
    if (!sb) return;
    const gen = generation.current;
    try {
      const [favs, rats, cols] = await Promise.all([repo.listFavorites(sb), repo.listRatings(sb), repo.listCollections(sb)]);
      if (gen !== generation.current) return;
      setFavorites(new Map(favs.filter((f) => f.list === "favorite").map((f) => [f.item_ref, f])));
      setWatchlist(new Map(favs.filter((f) => f.list === "watchlist").map((f) => [f.item_ref, f])));
      setCompleted(new Map(favs.filter((f) => f.list === "completed").map((f) => [f.item_ref, f])));
      setRatings(new Map(rats.map((r) => [r.item_ref, r])));
      setCollections(cols);
    } catch (err) {
      if (gen !== generation.current) return;
      toast.error("No pudimos cargar tu biblioteca", { description: (err as Error).message });
    }
  }, [sb]);

  useEffect(() => {
    if (!sb) return;
    let active = true;
    sb.auth.getUser().then(({ data }) => {
      if (!active) return;
      // getUser() re-validates the session with Supabase Auth (expired or revoked → null).
      setUser(data.user);
      setReady(true);
    });
    const clear = () => {
      generation.current += 1;
      setFavorites(new Map());
      setWatchlist(new Map());
      setCompleted(new Map());
      setRatings(new Map());
      setCollections([]);
    };
    let currentId: string | null = null;
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const nextId = session?.user?.id ?? null;
      setUser(session?.user ?? null);
      // A different account signed in (or out): never show the previous account's data.
      if (nextId !== currentId) {
        clear();
        currentId = nextId;
        if (nextId) load();
      }
      if (event === "SIGNED_OUT") clear();
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [sb, load]);

  const requireAuth = useCallback(() => {
    if (!sb) {
      toast.error("La cuenta de usuario no está disponible", { description: "Supabase no está configurado en este despliegue." });
      return false;
    }
    if (!user) {
      toast(LOGIN_HINT, { action: { label: "Entrar", onClick: () => router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`) } });
      return false;
    }
    return true;
  }, [sb, user, router]);

  const toggleFavorite = useCallback(
    async (item: ContentItem, list: repo.ListKind = "favorite") => {
      if (!requireAuth() || !sb) return;
      const map = list === "favorite" ? favorites : list === "watchlist" ? watchlist : completed;
      const set = list === "favorite" ? setFavorites : list === "watchlist" ? setWatchlist : setCompleted;
      const had = map.get(item.ref);
      // optimistic update
      set((m) => {
        const n = new Map(m);
        if (had) n.delete(item.ref);
        else n.set(item.ref, { ...repo.snapshot(item), id: "pending", list, keywords: item.keywords, language: item.language ?? null, created_at: new Date().toISOString() });
        return n;
      });
      try {
        if (had) {
          await repo.removeFavorite(sb, item.ref, list);
          toast(LIST_COPY[list].removed);
        } else {
          const row = await repo.addFavorite(sb, item, list);
          set((m) => new Map(m).set(item.ref, row));
          toast.success(LIST_COPY[list].added);
        }
      } catch (err) {
        set(map); // rollback
        toast.error("No se pudo guardar", { description: (err as Error).message });
      }
    },
    [sb, favorites, watchlist, completed, requireAuth],
  );

  const setRating = useCallback(
    async (item: ContentItem, value: RatingValue | null) => {
      if (!requireAuth() || !sb) return;
      const prev = ratings;
      try {
        if (value === null) {
          setRatings((m) => {
            const n = new Map(m);
            n.delete(item.ref);
            return n;
          });
          await repo.clearRating(sb, item.ref);
        } else {
          const row = await repo.rate(sb, item, value);
          setRatings((m) => new Map(m).set(item.ref, row));
          toast.success(value === "dislike" ? "Entendido: veremos menos cosas así" : "Tu perfil se ha actualizado");
        }
      } catch (err) {
        setRatings(prev);
        toast.error("No se pudo guardar la valoración", { description: (err as Error).message });
      }
    },
    [sb, ratings, requireAuth],
  );

  const refreshCollections = useCallback(async () => {
    if (!sb || !user) return;
    setCollections(await repo.listCollections(sb));
  }, [sb, user]);

  const createCollection = useCallback(
    async (name: string, description?: string) => {
      if (!requireAuth() || !sb) return null;
      try {
        const col = await repo.createCollection(sb, name, description);
        await refreshCollections();
        toast.success(`Colección «${col.name}» creada`);
        return col;
      } catch (err) {
        toast.error("No se pudo crear la colección", { description: (err as Error).message });
        return null;
      }
    },
    [sb, requireAuth, refreshCollections],
  );

  const addToCollection = useCallback(
    async (collectionId: string, item: ContentItem) => {
      if (!requireAuth() || !sb) return;
      try {
        await repo.addToCollection(sb, collectionId, item);
        await refreshCollections();
        const name = collections.find((c) => c.id === collectionId)?.name;
        toast.success(name ? `Añadido a «${name}»` : "Añadido a la colección");
      } catch (err) {
        toast.error("No se pudo añadir", { description: (err as Error).message });
      }
    },
    [sb, requireAuth, refreshCollections, collections],
  );

  const value = useMemo<LibraryState>(
    () => ({
      ready, configured: Boolean(sb), user, favorites, watchlist, completed, ratings, collections,
      toggleFavorite, setRating, refreshCollections, reload: load, createCollection, addToCollection, requireAuth,
    }),
    [ready, sb, user, favorites, watchlist, completed, ratings, collections, toggleFavorite, setRating, refreshCollections, load, createCollection, addToCollection, requireAuth],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLibrary() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}
