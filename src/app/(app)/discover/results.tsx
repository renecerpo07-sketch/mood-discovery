"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Compass, History } from "lucide-react";
import { useT } from "@/i18n/client";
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
  { key: "music", label: "search.groups.tracks", eyebrow: "Deezer" },
  { key: "movies", label: "common.categories.movies", eyebrow: "TMDB · Wikidata" },
  { key: "series", label: "common.categories.series", eyebrow: "TVmaze · TMDB" },
  { key: "books", label: "common.categories.books", eyebrow: "Google Books · Open Library" },
];

export function DiscoverResults() {
  const params = useSearchParams();
  const t = useT();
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
              <p className="eyebrow mb-3 flex items-center gap-2"><History className="size-3" /> {t("search.recent")}</p>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <Link key={r.id} href={`/discover?q=${encodeURIComponent(r.query)}`} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] text-soft hover:border-subtle hover:text-fg">
                    {r.query}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <EmptyState
            icon={Compass}
            title={t("discoverx.startTitle")}
            text={t("discoverx.startText")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {["In the Mood for Love", "Radiohead", "Cien años de soledad", "Dark"].map((s) => (
                  <Button key={s} nativeButton={false} variant="outline" className="rounded-full bg-panel" render={<Link href={`/discover?q=${encodeURIComponent(s)}`} />}>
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
      {q && data && total === 0 && <EmptyState icon={Compass} title={t("common.state.noResults", { q })} text={t("discoverx.spelling")} />}
      {q && data && ORDER.map((o) => <Rail key={o.key} eyebrow={o.eyebrow} title={t(o.label)} items={data[o.key]} action={data[o.key].length ? <Button nativeButton={false} variant="link" className="text-fg" render={<Link href={`/${o.key}?q=${encodeURIComponent(q)}`} />}>{t("common.actions.seeAll")}</Button> : null} />)}
      {data?.errors.length ? <p className="text-xs text-subtle">{t("discoverx.sourcesDown", { list: data.errors.join(" · ") })}</p> : null}
    </div>
  );
}
