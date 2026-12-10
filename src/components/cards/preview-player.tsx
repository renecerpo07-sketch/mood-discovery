"use client";

import { useRef, useState } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Plays Deezer's official 30-second preview. The source is /api/preview, which redirects
 * to a freshly signed URL each time (Deezer preview links expire after ~15 minutes).
 */
import { useT } from "@/i18n/client";

export function PreviewPlayer({ trackRef, title, className }: { trackRef: string; title: string; className?: string }) {
  const t = useT();
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused" | "error">("idle");
  const [progress, setProgress] = useState(0);

  async function toggle() {
    const el = audio.current;
    if (!el) return;
    if (state === "playing") {
      el.pause();
      return;
    }
    try {
      if (state === "idle" || state === "error") {
        setState("loading");
        el.src = `/api/preview?ref=${encodeURIComponent(trackRef)}&t=${Date.now()}`;
      }
      await el.play();
    } catch {
      setState("error");
    }
  }

  const label = state === "playing" ? `Pausar vista previa de ${title}` : `Escuchar 30 segundos de ${title}`;

  return (
    <div className={cn("flex items-center gap-3 rounded-full border border-line bg-panel py-1.5 pl-1.5 pr-5", className)}>
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fg text-canvas transition hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
      >
        {state === "loading" ? <Loader2 className="size-4 animate-spin" /> : state === "playing" ? <Pause className="size-4 fill-canvas" /> : <Play className="size-4 translate-x-px fill-canvas" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-fg">{state === "error" ? t("player.unavailable") : t("player.preview")}</p>
        <div className="mt-1.5 h-1 w-40 overflow-hidden rounded-full bg-line md:w-56" role="progressbar" aria-label={t("player.progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <div className="h-full rounded-full bg-fg transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <audio
        ref={audio}
        preload="none"
        onPlaying={() => setState("playing")}
        onPause={() => setState((s) => (s === "error" ? s : "paused"))}
        onEnded={() => {
          setState("idle");
          setProgress(0);
        }}
        onError={() => setState("error")}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) setProgress((el.currentTime / el.duration) * 100);
        }}
      />
    </div>
  );
}
