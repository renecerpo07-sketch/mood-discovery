"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { collectionSchema } from "@/lib/validation/schemas";

import { useT } from "@/i18n/client";

export function CollectionFormDialog({
  open,
  onOpenChange,
  initial,
  title,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: { name: string; description?: string | null };
  title: string;
  onSubmit: (v: { name: string; description: string }) => Promise<void>;
}) {
  const t = useT();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Reset the fields each time the dialog opens (derived-state pattern, no effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(initial?.name ?? "");
      setDescription(initial?.description ?? "");
      setError(null);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = collectionSchema.safeParse({ name, description });
    if (!parsed.success) return setError(t.has(parsed.error.issues[0].message) ? t(parsed.error.issues[0].message) : parsed.error.issues[0].message);
    setBusy(true);
    try {
      await onSubmit({ name: parsed.data.name, description: parsed.data.description ?? "" });
      onOpenChange(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-panel sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">{title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="col-name">{t("account.name")}</Label>
            <Input id="col-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t("modals.namePh")} autoFocus />
          </div>
          <div className="space-y-2">
            <Label htmlFor="col-desc">{t("modals.desc")}</Label>
            <Textarea id="col-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} rows={3} placeholder={t("modals.descPh")} />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t("common.actions.cancel")}</Button>
            <Button type="submit" disabled={busy}>{t("common.actions.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({ open, onOpenChange, title, text, confirm, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; text: string; confirm: string; onConfirm: () => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-panel sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">{title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-soft">{text}</p>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("common.actions.cancel")}</Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
              onOpenChange(false);
            }}
          >
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
