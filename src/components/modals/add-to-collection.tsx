"use client";

import { useState } from "react";
import { Check, FolderPlus, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLibrary } from "@/components/providers/library-provider";
import { collectionSchema } from "@/lib/validation/schemas";
import type { ContentItem } from "@/types/content";

export function AddToCollectionDialog({ item, open, onOpenChange }: { item: ContentItem; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { collections, createCollection, addToCollection } = useLibrary();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const parsed = collectionSchema.safeParse({ name });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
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
      <DialogContent className="bg-paper sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Añadir a una colección</DialogTitle>
          <DialogDescription className="line-clamp-1">«{item.title}»</DialogDescription>
        </DialogHeader>
        <div className="max-h-64 space-y-1 overflow-y-auto">
          {collections.length === 0 && <p className="py-3 text-sm text-mocha">Aún no tienes colecciones. Crea la primera:</p>}
          {collections.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={busy !== null}
              onClick={() => add(c.id)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted disabled:opacity-60"
            >
              <span>
                <span className="font-medium text-charcoal">{c.name}</span>
                <span className="ml-2 text-xs text-taupe">{c.collection_items?.[0]?.count ?? 0} elementos</span>
              </span>
              {added.has(c.id) ? <Check className="size-4 text-mocha" /> : <Plus className="size-4 text-taupe" />}
            </button>
          ))}
        </div>
        <form onSubmit={create} className="flex gap-2 border-t border-sand pt-4">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nueva colección…" maxLength={80} aria-label="Nombre de la nueva colección" aria-invalid={Boolean(error)} />
          <Button type="submit" disabled={busy !== null}>
            <FolderPlus /> Crear
          </Button>
        </form>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
