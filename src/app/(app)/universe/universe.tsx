"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Bookmark, FolderPlus, Heart, Images, Library, MoreHorizontal, Pencil, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ContentCard } from "@/components/cards/content-card";
import { Chip, EmptyState, GridSkeleton } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CollectionFormDialog, ConfirmDialog } from "@/components/modals/collection-form";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { deleteCollection, fromSnapshot, updateCollection, type CollectionRow } from "@/lib/database/repo";
import type { Category } from "@/types/content";
import { useI18n } from "@/i18n/client";
import { useSavedImages } from "@/hooks/use-saved-images";
import { PhotoMasonry } from "@/components/inspiration/photo-card";

type TabKey = "recent" | "favorites" | "images" | "watchlist" | "reading" | "albums" | "completed" | "collections" | Category;
const TABS: { key: TabKey }[] = [
  { key: "recent" },
  { key: "favorites" },
  { key: "collections" },
  { key: "images" },
  { key: "watchlist" },
  { key: "reading" },
  { key: "albums" },
  { key: "completed" },
  { key: "music" },
  { key: "movies" },
  { key: "series" },
  { key: "books" },
];

export function Universe() {
  const { ready, user, favorites, watchlist, completed, collections, createCollection, refreshCollections } = useLibrary();
  const [tab, setTab] = useState<TabKey>("recent");
  const [query, setQuery] = useState("");
  const { t } = useI18n();
  const images = useSavedImages();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CollectionRow | null>(null);
  const [deleting, setDeleting] = useState<CollectionRow | null>(null);

  const items = useMemo(() => {
    const favs = [...favorites.values()];
    const pending = [...watchlist.values()];
    const q = query.trim().toLowerCase();
    const match = (f: { title: string; subtitle: string | null; creators: string[] }) => !q || [f.title, f.subtitle ?? "", ...f.creators].some((x) => x.toLowerCase().includes(q));
    if (tab === "recent") {
      const all = new Map([...completed.values(), ...pending, ...favs].map((f) => [f.item_ref, f]));
      return [...all.values()].filter(match).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 40).map(fromSnapshot);
    }
    if (tab === "images") return [];
    if (q) return filterBy(tab).filter(match).map(fromSnapshot);
    if (tab === "favorites") return favs.map(fromSnapshot);
    if (tab === "watchlist") return pending.filter((f) => f.category === "movies" || f.category === "series").map(fromSnapshot);
    if (tab === "reading") return pending.filter((f) => f.category === "books").map(fromSnapshot);
    if (tab === "completed") return [...completed.values()].map(fromSnapshot);
    if (tab === "collections") return [];
    // every saved list, de-duplicated by item
    const all = new Map([...completed.values(), ...pending, ...favs].map((f) => [f.item_ref, f]));
    if (tab === "albums") return [...all.values()].filter((f) => f.kind === "album" || f.kind === "artist").map(fromSnapshot);
    return [...all.values()].filter((f) => f.category === tab).map(fromSnapshot);

    function filterBy(k: TabKey) {
      const every = new Map([...completed.values(), ...pending, ...favs].map((f) => [f.item_ref, f]));
      if (k === "favorites") return favs;
      if (k === "watchlist") return pending.filter((f) => f.category === "movies" || f.category === "series");
      if (k === "reading") return pending.filter((f) => f.category === "books");
      if (k === "completed") return [...completed.values()];
      if (k === "albums") return [...every.values()].filter((f) => f.kind === "album" || f.kind === "artist");
      return [...every.values()].filter((f) => f.category === k);
    }
  }, [tab, favorites, watchlist, completed, query]);
  const shownImages = images.items.filter((i) => !query.trim() || [i.alt ?? "", i.photographer ?? "", i.aesthetic ?? ""].some((x) => x.toLowerCase().includes(query.trim().toLowerCase())));

  if (!ready) return <GridSkeleton />;
  if (!user) return <EmptyState icon={Library} title={t("collection.signIn")} action={<Button nativeButton={false} render={<Link href="/login?next=/universe" />}>{t("common.actions.signIn")}</Button>} />;

  const sb = getBrowserSupabase()!;
  const move = async (c: CollectionRow, dir: -1 | 1) => {
    const idx = collections.findIndex((x) => x.id === c.id);
    if (!collections[idx + dir]) return;
    const order = [...collections];
    [order[idx], order[idx + dir]] = [order[idx + dir], order[idx]];
    try {
      // Renumber every collection so positions stay dense and unambiguous.
      await Promise.all(order.map((col, pos) => (col.position !== pos ? updateCollection(sb, col.id, { position: pos }) : null)));
      await refreshCollections();
    } catch (e) {
      toast.error(t("collection.reorderError"), { description: (e as Error).message });
    }
  };

  return (
    <div>
      <div className="scrollbar-none -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
        {TABS.map((x) => (
          <Chip key={x.key} active={tab === x.key} onClick={() => setTab(x.key)} className="shrink-0">
            {t(`collection.tabs.${x.key}`)}
            {x.key === "images" && images.items.length ? <span className="text-subtle">{images.items.length}</span> : null}
          </Chip>
        ))}
      </div>

      {tab !== "collections" && (
        <label className="mb-8 flex h-11 max-w-md items-center gap-3 rounded-full border border-line bg-panel px-4 focus-within:border-violet">
          <Search className="size-4 text-subtle" />
          <span className="sr-only">{t("collection.search")}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("collection.search")} className="h-full flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-subtle" />
        </label>
      )}

      {tab === "images" && (
        shownImages.length ? (
          <PhotoMasonry>
            {shownImages.map((img) => (
              <figure key={img.id} className="group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-line bg-panel">
                {/* eslint-disable-next-line @next/next/no-img-element -- saved Pexels / Openverse photo */}
                <img src={img.thumb_url ?? img.image_url} alt={img.alt ?? ""} loading="lazy" referrerPolicy="no-referrer" className="w-full object-cover" style={{ aspectRatio: img.width && img.height ? `${img.width} / ${img.height}` : undefined }} />
                <figcaption className="flex items-center justify-between gap-2 p-3 text-xs text-soft">
                  <span className="min-w-0 truncate">
                    {img.photographer_url ? <a href={img.photographer_url} target="_blank" rel="noreferrer" className="font-semibold text-fg hover:underline">{img.photographer}</a> : <span className="font-semibold text-fg">{img.photographer ?? "—"}</span>}
                    {" · "}{img.provider === "pexels" ? "Pexels" : "Openverse"}{img.license ? ` · ${img.license}` : ""}
                  </span>
                  <span className="flex shrink-0 gap-1">
                    {img.page_url && <a href={img.page_url} target="_blank" rel="noreferrer" className="rounded-full px-2 py-1 hover:bg-veil-5 hover:text-fg">{t("common.actions.open")}</a>}
                    <button type="button" onClick={() => images.remove(img.id)} className="rounded-full px-2 py-1 hover:bg-veil-5 hover:text-fg">{t("common.actions.remove")}</button>
                  </span>
                </figcaption>
              </figure>
            ))}
          </PhotoMasonry>
        ) : (
          <EmptyState
            icon={Images}
            title={images.error ? t("collection.imagesUnavailable") : t("collection.imagesEmpty")}
            text={images.error ? t("collection.imagesUnavailableText") : t("collection.imagesEmptyText")}
            action={<Button nativeButton={false} variant="outline" className="rounded-full bg-panel" render={<Link href="/inspiration" />}>{t("nav.inspiration")}</Button>}
          />
        )
      )}

      {tab !== "collections" && tab !== "images" && (
        items.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {items.map((item, i) => <ContentCard key={item.ref} item={item} index={i} showCategory />)}
          </div>
        ) : (
          <EmptyState
            icon={tab === "watchlist" || tab === "reading" ? Bookmark : Heart}
            title={query ? t("common.state.noResults", { q: query }) : tab === "watchlist" || tab === "reading" ? t("collection.pendingEmpty") : t("collection.empty")}
            text={t("collection.emptyText")}
            action={<Button nativeButton={false} variant="outline" className="rounded-full bg-panel" render={<Link href="/discover" />}>{t("collection.discover")}</Button>}
          />
        )
      )}

      {tab === "collections" && (
        <div>
          <div className="mb-6 flex justify-end">
            <Button className="rounded-full" onClick={() => setCreating(true)}><FolderPlus /> {t("collection.new")}</Button>
          </div>
          {collections.length === 0 ? (
            <EmptyState icon={Library} title={t("collection.noCollections")} text={t("collection.noCollectionsText")} />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {collections.map((c, i) => (
                <li key={c.id} className="group flex items-center gap-4 rounded-2xl border border-line bg-panel p-5 hover:border-subtle">
                  <Link href={`/universe/${c.id}`} className="min-w-0 flex-1">
                    <p className="font-heading text-lg font-bold text-fg">{c.name}</p>
                    {c.description && <p className="line-clamp-1 text-sm text-soft">{c.description}</p>}
                    <p className="mt-1 text-xs text-subtle">{t("common.count.items", { count: c.collection_items?.[0]?.count ?? 0 })}</p>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("collection.options", { name: c.name })} />}>
                      <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditing(c)}><Pencil /> {t("collection.edit")}</DropdownMenuItem>
                      <DropdownMenuItem disabled={i === 0} onClick={() => move(c, -1)}><ArrowUp /> {t("collection.up")}</DropdownMenuItem>
                      <DropdownMenuItem disabled={i === collections.length - 1} onClick={() => move(c, 1)}><ArrowDown /> {t("collection.down")}</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleting(c)}><Trash2 /> {t("collection.delete")}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <CollectionFormDialog open={creating} onOpenChange={setCreating} title={t("collection.new")} onSubmit={async (v) => { await createCollection(v.name, v.description); }} />
      <CollectionFormDialog
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        title={t("collection.editTitle")}
        initial={editing ?? undefined}
        onSubmit={async (v) => {
          if (!editing) return;
          await updateCollection(sb, editing.id, { name: v.name, description: v.description || null });
          await refreshCollections();
          toast.success(t("collection.updated"));
        }}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("collection.deleteTitle")}
        text={t("collection.deleteText", { name: deleting?.name ?? "" })}
        confirm={t("collection.delete")}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteCollection(sb, deleting.id);
            await refreshCollections();
            toast(t("collection.deleted"));
          } catch (e) {
            toast.error(t("collection.deleteError"), { description: (e as Error).message });
          }
        }}
      />
    </div>
  );
}
