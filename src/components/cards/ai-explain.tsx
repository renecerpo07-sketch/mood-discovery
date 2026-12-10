"use client";

import { useState, useSyncExternalStore } from "react";
import { Loader2, WandSparkles } from "lucide-react";
import { api } from "@/hooks/use-api";

const AI_KEY_STORAGE = "mood.ai.key";

/**
 * Optional AI-written explanation. Only rendered when the user saved their own key in Ajustes
 * (the server may also have one configured). The rule-based explanation is always shown first.
 */
import { useT } from "@/i18n/client";

export function AiExplain({ seedRef, candidateRef }: { seedRef: string; candidateRef: string }) {
  const t = useT();
  const key = useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    },
    () => localStorage.getItem(AI_KEY_STORAGE),
    () => null,
  );
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!key) return null;

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ explanation: string }>("/api/ai/explain", {
        method: "POST",
        headers: { "content-type": "application/json", "x-user-ai-key": key! },
        body: JSON.stringify({ seed: seedRef, candidate: candidateRef }),
      });
      setText(res.explanation);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (text) return <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[12.5px] leading-relaxed text-fg"><span className="eyebrow mr-1 !text-[9px]">IA</span>{text}</p>;
  return (
    <div className="mt-1.5">
      <button type="button" onClick={run} disabled={loading} className="inline-flex items-center gap-1 text-[12px] text-soft underline-offset-4 hover:text-fg hover:underline disabled:opacity-60">
        {loading ? <Loader2 className="size-3 animate-spin" /> : <WandSparkles className="size-3" />} {t("player.ai")}
      </button>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
