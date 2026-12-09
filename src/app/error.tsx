"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-heading text-2xl font-bold">Algo se ha torcido.</h1>
      <p className="max-w-sm text-sm text-mocha">No pudimos cargar esta sección. Puede ser un problema temporal de uno de los catálogos.</p>
      <Button className="rounded-full" onClick={reset}>Reintentar</Button>
    </div>
  );
}
