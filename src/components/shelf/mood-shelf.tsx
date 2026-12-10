"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useT } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";
import { useLibrary } from "@/components/providers/library-provider";
import { fromSnapshot } from "@/lib/database/repo";
import { Chip, SectionHeader } from "@/components/layout/primitives";
import { ErrorState } from "@/components/layout/states";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { Rail } from "@/components/carousels/rail";
import { MOODS, isMoodId, type MoodId } from "@/lib/recommendations/moods";
import type { Recommendation } from "@/types/content";

type Kind = "music" | "movies" | "books";
const DEFAULT: Record<Kind, MoodId> = { music: "energetic", movies: "mysterious", books: "reflective" };

/**
 * Shared shelf for Mood Playlists, Cinema Room and Bookshelf: the user's own list,
 * live recommendations for a mood in one category, and curated paths into the catalog.
 */
export function MoodShelf({ kind, paths }: { kind: Kind; paths: { id: string; href: string }[] }) {
  const t = useT();
  const labels = useLabels();
  const router = useRouter();
  const sp = useSearchParams();
  const raw = sp.get("m") ?? "";
  const mood: MoodId = isMoodId(raw) ? raw : DEFAULT[kind];
  const { user, watchlist, favorites } = useLibrary();
  const { data, error, loading, retry } = useApi<Record<"music" | "movies" | "series" | "books", Recommendation[]> & { errors: string[] }>(`/api/mood?moods=${mood}`);

  const mine = [...(kind === "music" ? favorites : watchlist).values()]
    .filter((r) => (kind === "movies" ? r.category === "movies" || r.category === "series" : r.category === kind))
    .map(fromSnapshot);

  return (
    <div className="space-y-14">
      <section>
        {mine.length && user ? (
          <Rail items={mine.slice(0, 20)} eyebrow={t(`shelf.${kind}.mineEyebrow`)} title={t(`shelf.${kind}.mine`)} />
        ) : (
          <SectionHeader eyebrow={t(`shelf.${kind}.mineEyebrow`)} title={t(`shelf.${kind}.mine`)} />
        )}
        {!user ? (
          <p className="text-sm text-soft">
            {t(`shelf.${kind}.signedOut`)}{" "}
            <Link href="/login" className="font-semibold text-lavender hover:underline">{t("common.actions.signIn")}</Link>
          </p>
        ) : mine.length ? null : (
          <p className="text-sm text-soft">{t(`shelf.${kind}.emptyMine`)}</p>
        )}
      </section>

      <section>
        <SectionHeader eyebrow={t(`shelf.${kind}.moodEyebrow`)} title={t(`shelf.${kind}.moodTitle`, { mood: labels.mood(mood).name })} />
        <div className="mb-6 flex flex-wrap gap-2">
          {MOODS.slice(0, 14).map((m) => (
            <Chip key={m.id} active={m.id === mood} onClick={() => router.replace(`?m=${m.id}`, { scroll: false })}>
              <span aria-hidden className="size-2 rounded-full" style={{ background: `linear-gradient(135deg, ${m.colors[0]}, ${m.colors[1]})` }} />
              {labels.mood(m.id).name}
            </Chip>
          ))}
        </div>
        {error ? (
          <ErrorState message={error.message} onRetry={retry} />
        ) : loading || !data ? (
          <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />)}</div>
        ) : (
          <div className="space-y-10">
            <RecommendationGrid recs={data[kind]} source="mood" empty={t("moodx.emptySource")} />
            {kind === "movies" && data.series.length > 0 && (
              <div>
                <h3 className="mb-4 font-heading text-xl font-bold text-fg">{t("shelf.movies.series")}</h3>
                <RecommendationGrid recs={data.series.slice(0, 6)} source="mood" />
              </div>
            )}
          </div>
        )}
        {kind === "music" && <p className="mt-4 text-xs text-subtle">{t("shelf.music.previewNote")}</p>}
      </section>

      <section>
        <SectionHeader eyebrow={t(`shelf.${kind}.pathsEyebrow`)} title={t(`shelf.${kind}.paths`)} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {paths.map((p) => (
            <Link key={p.id} href={p.href} className="group flex items-start justify-between gap-3 rounded-2xl border border-line bg-panel/60 p-5 transition hover:border-violet">
              <span>
                <span className="block font-heading text-lg font-bold text-fg">{t(`shelf.${kind}.path.${p.id}.name`)}</span>
                <span className="mt-1 block text-sm text-soft">{t(`shelf.${kind}.path.${p.id}.line`)}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-subtle transition group-hover:text-lavender" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
