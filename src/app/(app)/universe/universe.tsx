"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Bookmark, FolderPlus, Heart, Library, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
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

const TABS: { key: "favorites" | "watchlist" | "collections" | Category; label: string }[] = [
  { key: "favorites", label: "Mis favoritos" },
  { key: "music", label: "Mi música" },
  { key: "movies", label: "Mis películas" },
  { key: "series", label: "Mis series" },
  { key: "books", label: "Mis libros" },
  { key: "watchlist", label: "Mi lista pendiente" },
  { key: "collections", label: "Mis colecciones" },
];

export function Universe() {
  const { ready, user, favorites, watchlist, collections, createCollection, refreshCollections } = useLibrary();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("favorites");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CollectionRow | null>(null);
  const [deleting, setDeleting] = useState<CollectionRow | null>(null);

  const items = useMemo(() => {
    const favs = [...favorites.values()];
    if (tab === "favorites") return favs.map(fromSnapshot);
    if (tab === "watchlist") return [...watchlist.values()].map(fromSnapshot);
    if (tab === "collections") return [];
    // category tabs include favorites + pending of that category
    const all = new Map([...watchlist.values(), ...favs].map((f) => [f.item_ref, f]));
    return [...all.values()].filter((f) => f.category === tab).map(fromSnapshot);
  }, [tab, favorites, watchlist]);

  if (!ready) return <GridSkeleton />;
  if (!user) return <EmptyState icon={Library} title="Inicia sesión para ver tu universo" action={<Button nativeButton={false} render={<Link href="/login?next=/universe" />}>Entrar</Button>} />;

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
      toast.error("No se pudo reordenar", { description: (e as Error).message });
    }
  };

  return (
    <div>
      <div className="scrollbar-none -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
        {TABS.map((t) => (
          <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)} className="shrink-0">
            {t.label}
          </Chip>
        ))}
      </div>

      {tab !== "collections" && (
        items.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {items.map((item, i) => <ContentCard key={item.ref} item={item} index={i} showCategory />)}
          </div>
        ) : (
          <EmptyState
            icon={tab === "watchlist" ? Bookmark : Heart}
            title={tab === "watchlist" ? "Tu lista pendiente está vacía" : "Aún no hay nada aquí"}
            text="Usa el corazón o el botón «Pendiente» en cualquier ficha para guardarla."
            action={<Button nativeButton={false} variant="outline" className="rounded-full bg-paper" render={<Link href="/discover" />}>Descubrir contenido</Button>}
          />
        )
      )}

      {tab === "collections" && (
        <div>
          <div className="mb-6 flex justify-end">
            <Button className="rounded-full" onClick={() => setCreating(true)}><FolderPlus /> Nueva colección</Button>
          </div>
          {collections.length === 0 ? (
            <EmptyState icon={Library} title="Sin colecciones todavía" text="Agrupa canciones, películas, series y libros por la razón que quieras: un viaje, una estación, una persona." />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {collections.map((c, i) => (
                <li key={c.id} className="group flex items-center gap-4 rounded-2xl border border-sand bg-paper p-5 hover:border-taupe">
                  <Link href={`/universe/${c.id}`} className="min-w-0 flex-1">
                    <p className="font-heading text-lg font-bold text-charcoal">{c.name}</p>
                    {c.description && <p className="line-clamp-1 text-sm text-mocha">{c.description}</p>}
                    <p className="mt-1 text-xs text-taupe">{c.collection_items?.[0]?.count ?? 0} elementos</p>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Opciones de ${c.name}`} />}>
                      <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditing(c)}><Pencil /> Editar</DropdownMenuItem>
                      <DropdownMenuItem disabled={i === 0} onClick={() => move(c, -1)}><ArrowUp /> Subir</DropdownMenuItem>
                      <DropdownMenuItem disabled={i === collections.length - 1} onClick={() => move(c, 1)}><ArrowDown /> Bajar</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleting(c)}><Trash2 /> Eliminar</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <CollectionFormDialog open={creating} onOpenChange={setCreating} title="Nueva colección" onSubmit={async (v) => { await createCollection(v.name, v.description); }} />
      <CollectionFormDialog
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        title="Editar colección"
        initial={editing ?? undefined}
        onSubmit={async (v) => {
          if (!editing) return;
          await updateCollection(sb, editing.id, { name: v.name, description: v.description || null });
          await refreshCollections();
          toast.success("Colección actualizada");
        }}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="¿Eliminar colección?"
        text={`Se eliminará «${deleting?.name}» y su lista de elementos. El contenido seguirá en tus favoritos si lo guardaste allí. No se puede deshacer.`}
        confirm="Eliminar"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteCollection(sb, deleting.id);
            await refreshCollections();
            toast("Colección eliminada");
          } catch (e) {
            toast.error("No se pudo eliminar", { description: (e as Error).message });
          }
        }}
      />
    </div>
  );
}
