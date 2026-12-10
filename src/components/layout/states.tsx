"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

/** Error box. `message` may be an error code from our API (translated) or ready-made text. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useT();
  const text = t.has(`common.errors.${message}`) ? t(`common.errors.${message}`) : message;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-line bg-panel px-5 py-4 text-sm text-soft">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="flex-1">
        <p>{text}</p>
        {onRetry && (
          <Button variant="link" className="h-auto p-0 text-fg" onClick={onRetry}>
            {t("common.actions.retry")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 10, aspect = "aspect-[2/3]" }: { count?: number; aspect?: string }) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5" aria-busy="true" aria-label={t("common.state.loading")}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className={cn("animate-pulse rounded-xl bg-line/60", aspect)} />
          <div className="h-3 w-3/4 animate-pulse rounded bg-line/60" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-line/40" />
        </div>
      ))}
    </div>
  );
}
