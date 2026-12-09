"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Compass, History } from "lucide-react";
import { UniversalSearch } from "@/components/search/universal-search";
import { Rail } from "@/components/carousels/rail";
import { EmptyState, ErrorState, GridSkeleton } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { listSearches, logSearch } from "@/lib/database/repo";
import type { Category, ContentItem } from "@/types/content";
import { useState } from "react";

type AllResults = Record<Category, ContentItem[]> & { errors: string[] };

const ORDER: { key: Category; label: string; eyebrow: string }[] = [
  { key: "music", label: "Canciones", eyebrow: "Deezer" },
  { key: "movies", label: "Películas", eyebrow: "Cine" },
  { key: "series", label: "Series", eyebrow: "Televisión" },
  { key: "books", label: "Libros", eyebrow: "Google Books · Open Library" },
];

export function DiscoverResults() {
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const { user } = useLibrary();
  const { data, error, loading, retry } = useApi<AllResults>(q ? `/api/search?category=all&q=${encodeURIComponent(q)}` : null);
  const [recent, setRecent] = useState<{ id: string; query: string }[]>([]);

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !user) return;
    if (q) logSearch(sb, q, "all").catch(() => {});
    else listSearches(sb, 8).then(setRecent).catch(() => {});
  }, [q, user]);

  const total = data ? ORDER.reduce((n, o) => n + data[o.key].length, 0) : 0;

  return (
    <div className="space-y-14">
      <UniversalSearch key={q} size="lg" defaultValue={q} autoFocus={!q} />

      {!q && (
        <div className="space-y-6">
          {recent.length > 0 && (
            <div>
              <p className="eyebrow mb-3 flex items-center gap-2"><History className="size-3" /> Búsquedas recientes</p>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <Link key={r.id} href={`/discover?q=${encodeURIComponent(r.query)}`} className="rounded-full border border-sand bg-paper px-3.5 py-1.5 text-[13px] text-mocha hover:border-taupe hover:text-charcoal">
                    {r.query}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <EmptyState
            icon={Compass}
            title="¿Por dónde empezamos?"
            text="Prueba con algo que te haya marcado: una película de tu infancia, el último disco que escuchaste en bucle o el libro que regalas siempre."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {["In the Mood for Love", "Radiohead", "Cien años de soledad", "Dark"].map((s) => (
                  <Button key={s} nativeButton={false} variant="outline" className="rounded-full bg-paper" render={<Link href={`/discover?q=${encodeURIComponent(s)}`} />}>
                    {s}
                  </Button>
                ))}
              </div>
            }
          />
        </div>
      )}

      {q && error && <ErrorState message={error.message} onRetry={retry} />}
      {q && loading && <GridSkeleton count={5} />}
      {q && data && total === 0 && <EmptyState icon={Compass} title={`Nada para «${q}»`} text="Revisa la ortografía o prueba con el nombre original." />}
      {q && data && ORDER.map((o) => <Rail key={o.key} eyebrow={o.eyebrow} title={o.label} items={data[o.key]} action={data[o.key].length ? <Button nativeButton={false} variant="link" className="text-charcoal" render={<Link href={`/${o.key}?q=${encodeURIComponent(q)}`} />}>Ver todo</Button> : null} />)}
      {data?.errors.length ? <p className="text-xs text-taupe">Algunas fuentes no respondieron: {data.errors.join(" · ")}</p> : null}
    </div>
  );
}
