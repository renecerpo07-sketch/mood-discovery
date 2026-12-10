"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Library, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Cover, EmptyState, ErrorState, GridSkeleton, PageHeader } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { CollectionFormDialog, ConfirmDialog } from "@/components/modals/collection-form";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { deleteCollection, getCollection, moveCollectionItem, removeFromCollection, updateCollection, type CollectionItemRow, type CollectionRow } from "@/lib/database/repo";
import { itemHref } from "@/types/content";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

type Detail = CollectionRow & { items: CollectionItemRow[] };

export function CollectionDetail({ id }: { id: string }) {
  const router = useRouter();
  const t = useT();
  const { ready, user, refreshCollections } = useLibrary();
  const [data, setData] = useState<Detail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const sb = getBrowserSupabase();

  const load = useCallback(async () => {
    if (!sb) return;
    try {
      setData(await getCollection(sb, id));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [sb, id]);

  useEffect(() => {
    // Fetch from Supabase once the session is known (external system → state).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) load();
  }, [user, load]);

  if (!ready || (user && data === undefined && !error)) return <GridSkeleton count={5} />;
  if (!user || !sb) return <EmptyState icon={Library} title={t("collectionx.signIn")} />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <EmptyState icon={Library} title={t("collectionx.notFound")} action={<Button nativeButton={false} render={<Link href="/universe" />}>{t("onboarding.back")}</Button>} />;

  const move = async (idx: number, dir: -1 | 1) => {
    const order = [...data.items];
    if (!order[idx + dir]) return;
    [order[idx], order[idx + dir]] = [order[idx + dir], order[idx]];
    setData({ ...data, items: order });
    try {
      await Promise.all(order.map((it, pos) => (it.position !== pos ? moveCollectionItem(sb, it.id, pos) : null)));
      await load();
    } catch (e) {
      toast.error("No se pudo reordenar", { description: (e as Error).message });
      load();
    }
  };

  const remove = async (it: CollectionItemRow) => {
    setData({ ...data, items: data.items.filter((x) => x.id !== it.id) });
    try {
      await removeFromCollection(sb, it.id);
      refreshCollections();
      toast(t("collectionx.removed", { title: it.title }));
    } catch (e) {
      toast.error("No se pudo quitar", { description: (e as Error).message });
      load();
    }
  };

  return (
    <div>
      <Link href="/universe" className="mb-6 inline-flex items-center gap-1.5 text-sm text-soft hover:text-fg"><ArrowLeft className="size-4" /> My Universe</Link>
      <PageHeader eyebrow={`${t("pages.collectionOne")} · ${t("common.count.items", { count: data.items.length })}`} title={data.name} lead={data.description ?? undefined}>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-full bg-panel" onClick={() => setEditing(true)}><Pencil /> Editar</Button>
          <Button variant="destructive" className="rounded-full" onClick={() => setDeleting(true)}><Trash2 /> Eliminar</Button>
        </div>
      </PageHeader>

      {data.items.length === 0 ? (
        <EmptyState icon={Library} title={t("collectionx.empty")} text={t("collectionx.emptyText")} action={<Button nativeButton={false} variant="outline" className="rounded-full bg-panel" render={<Link href="/discover" />}>{t("nav.discover")}</Button>} />
      ) : (
        <ol className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {data.items.map((it, i) => (
            <li key={it.id} className="group relative">
              <Link href={itemHref({ ref: it.item_ref, category: it.category })}>
                <Cover src={it.image_url} alt={it.title} category={it.category} className={cn(it.category === "music" ? "aspect-square" : "aspect-[2/3]")} />
                <p className="eyebrow mt-3 !text-[10px]">{t(`common.categories.${it.category}`)}{it.year ? ` · ${it.year}` : ""}</p>
                <p className="line-clamp-2 font-heading text-[15px] font-bold text-fg">{it.title}</p>
                {it.subtitle && <p className="line-clamp-1 text-[13px] text-soft">{it.subtitle}</p>}
              </Link>
              <div className="absolute right-2 top-2 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                <Button size="icon-sm" variant="secondary" className="rounded-full" aria-label={t("collectionx.moveBefore")} disabled={i === 0} onClick={() => move(i, -1)}><ArrowLeft /></Button>
                <Button size="icon-sm" variant="secondary" className="rounded-full" aria-label={t("collectionx.moveAfter")} disabled={i === data.items.length - 1} onClick={() => move(i, 1)}><ArrowRight /></Button>
                <Button size="icon-sm" variant="secondary" className="rounded-full" aria-label={`Quitar ${it.title}`} onClick={() => remove(it)}><X /></Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <CollectionFormDialog
        open={editing}
        onOpenChange={setEditing}
        title={t("collection.editTitle")}
        initial={data}
        onSubmit={async (v) => {
          await updateCollection(sb, data.id, { name: v.name, description: v.description || null });
          await load();
          refreshCollections();
          toast.success(t("collection.updated"));
        }}
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("collection.deleteTitle")}
        text={t("collection.deleteText", { name: data.name })}
        confirm={t("common.actions.delete")}
        onConfirm={async () => {
          await deleteCollection(sb, data.id);
          await refreshCollections();
          toast(t("collection.deleted"));
          router.push("/universe");
        }}
      />
    </div>
  );
}
