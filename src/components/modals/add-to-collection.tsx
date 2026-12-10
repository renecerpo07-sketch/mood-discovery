"use client";

import { useState } from "react";
import { Check, FolderPlus, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLibrary } from "@/components/providers/library-provider";
import { collectionSchema } from "@/lib/validation/schemas";
import type { ContentItem } from "@/types/content";

import { useT } from "@/i18n/client";

export function AddToCollectionDialog({ item, open, onOpenChange }: { item: ContentItem; open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const { collections, createCollection, addToCollection } = useLibrary();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const parsed = collectionSchema.safeParse({ name });
    if (!parsed.success) return setError(t.has(parsed.error.issues[0].message) ? t(parsed.error.issues[0].message) : parsed.error.issues[0].message);
    setError(null);
    setBusy("new");
    const col = await createCollection(parsed.data.name);
    if (col) {
      await addToCollection(col.id, item);
      setAdded((s) => new Set(s).add(col.id));
      setName("");
    }
    setBusy(null);
  }

  async function add(id: string) {
    setBusy(id);
    await addToCollection(id, item);
    setAdded((s) => new Set(s).add(id));
    setBusy(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-panel sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">{t("modals.addTitle")}</DialogTitle>
          <DialogDescription className="line-clamp-1">«{item.title}»</DialogDescription>
        </DialogHeader>
        <div className="max-h-64 space-y-1 overflow-y-auto">
          {collections.length === 0 && <p className="py-3 text-sm text-soft">{t("modals.noCollections")}</p>}
          {collections.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={busy !== null}
              onClick={() => add(c.id)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted disabled:opacity-60"
            >
              <span>
                <span className="font-medium text-fg">{c.name}</span>
                <span className="ml-2 text-xs text-subtle">{t("common.count.items", { count: c.collection_items?.[0]?.count ?? 0 })}</span>
              </span>
              {added.has(c.id) ? <Check className="size-4 text-soft" /> : <Plus className="size-4 text-subtle" />}
            </button>
          ))}
        </div>
        <form onSubmit={create} className="flex gap-2 border-t border-line pt-4">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("modals.newPh")} maxLength={80} aria-label={t("modals.newName")} aria-invalid={Boolean(error)} />
          <Button type="submit" disabled={busy !== null}>
            <FolderPlus /> Crear
          </Button>
        </form>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
