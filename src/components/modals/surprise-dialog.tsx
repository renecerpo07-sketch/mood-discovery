"use client";

import { useState } from "react";
import { Shuffle, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RecommendationCard } from "@/components/cards/content-card";
import { ErrorState } from "@/components/layout/primitives";
import { api } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { logRecommendation } from "@/lib/database/repo";
import { THEME_LABEL, type Theme } from "@/lib/recommendations/taxonomy";
import type { Recommendation } from "@/types/content";
import { cn } from "@/lib/utils";

interface SurpriseResponse { themes: Theme[]; picks: Recommendation[]; errors: string[] }

export function SurpriseButton({ className, variant = "default", label = "Surprise me" }: { className?: string; variant?: "default" | "outline"; label?: string }) {
  const { user } = useLibrary();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SurpriseResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function roll() {
    setLoading(true);
    setError(null);
    try {
      const res = await api<SurpriseResponse>("/api/surprise", { cache: "no-store" });
      setData(res);
      if (!res.picks.length) setError(res.errors[0] ?? "No encontramos sorpresas esta vez. Prueba de nuevo.");
      const sb = getBrowserSupabase();
      if (sb && user) res.picks.forEach((p) => logRecommendation(sb, p, "surprise").catch(() => {}));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        variant={variant}
        className={cn("h-11 rounded-full px-5", className)}
        onClick={() => {
          setOpen(true);
          roll();
        }}
      >
        <Sparkles /> {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-canvas sm:max-w-2xl">
          <DialogHeader>
            <p className="eyebrow">Surprise me</p>
            <DialogTitle className="font-heading text-2xl font-extrabold tracking-tight">Algo que no esperabas</DialogTitle>
            <DialogDescription>
              {data?.themes.length
                ? `Hoy cruzamos ${THEME_LABEL[data.themes[0]]} con ${THEME_LABEL[data.themes[1]]}. Nada de lo que ya guardaste o descartaste.`
                : "Mezclamos tus gustos con territorios que aún no has explorado."}
            </DialogDescription>
          </DialogHeader>
          {error && <ErrorState message={error} onRetry={roll} />}
          <div className="grid gap-3">
            <AnimatePresence mode="popLayout">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <motion.div key={`s${i}`} exit={{ opacity: 0 }} className="h-36 animate-pulse rounded-2xl bg-line/50" />)
                : data?.picks.map((rec, i) => <RecommendationCard key={rec.item.ref} rec={rec} index={i} onOpen={() => setOpen(false)} />)}
            </AnimatePresence>
          </div>
          <Button variant="outline" className="h-10 rounded-full" onClick={roll} disabled={loading}>
            <Shuffle /> Otra sorpresa
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
