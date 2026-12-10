"use client";

import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-heading text-2xl font-bold">{t("errorsx.title")}</h1>
      <p className="max-w-sm text-sm text-soft">{t("errorsx.text")}</p>
      <Button className="rounded-full" onClick={reset}>{t("common.actions.retry")}</Button>
    </div>
  );
}
