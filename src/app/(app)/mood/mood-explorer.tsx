"use client";

/* eslint-disable @next/next/no-img-element -- credited Pexels / Openverse photos */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Shuffle, Smile, X } from "lucide-react";
import { MoodPicker } from "@/components/search/mood-picker";
import { RecommendationGrid } from "@/components/carousels/similar-section";
import { Chip, EmptyState, SectionHeader } from "@/components/layout/primitives";
import { ErrorState } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { trackMood } from "@/lib/database/repo";
import { isMoodId, MOOD_BY_ID, type Mood, type MoodId } from "@/lib/recommendations/moods";
import type { Recommendation } from "@/types/content";
import type { PhotoDTO } from "@/components/inspiration/photo-card";
import { useT } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";

interface MoodResponse { mood: Mood; moods: Mood[]; movies: Recommendation[]; series: Recommendation[]; music: Recommendation[]; books: Recommendation[]; errors: string[] }

const TABS = ["all", "music", "movies", "series", "books"] as const;
const MAX = 3;

export function MoodExplorer() {
  const t = useT();
  const labels = useLabels();
  const router = useRouter();
  const params = useSearchParams();
  const selected = (params.get("m") ?? "").split(",").filter(isMoodId).slice(0, MAX) as MoodId[];
  const key = selected.join(",");
  const [pageState, setPageState] = useState({ key, page: 1 });
  const page = pageState.key === key ? pageState.page : 1; // reset page when the selection changes
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const { user } = useLibrary();
  const { data, error, loading, retry } = useApi<MoodResponse>(key ? `/api/mood?moods=${key}&page=${page}` : null);
  const lead = selected[0] ? MOOD_BY_ID[selected[0]] : null;
  const last = selected[selected.length - 1];

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (last && sb && user) trackMood(sb, last).catch(() => {});
  }, [last, user]);

  const setSelection = (ids: MoodId[]) => router.replace(ids.length ? `/mood?m=${ids.join(",")}` : "/mood", { scroll: false });
  const toggle = (id: MoodId) => {
    if (selected.includes(id)) return setSelection(selected.filter((x) => x !== id));
    setSelection([...selected, id].slice(-MAX));
  };
  const sections = (["music", "movies", "series", "books"] as const).filter((k) => tab === "all" || tab === k);
  const names = selected.map((id) => labels.mood(id).name);

  return (
    <div className="space-y-12">
      <div className="space-y-3">
        <p className="text-sm text-soft">{t("moodx.pickHint", { max: MAX })}</p>
        <MoodPicker multiple value={selected} onChange={toggle} />
      </div>

      {!lead && <EmptyState icon={Smile} title={t("moodx.emptyTitle")} text={t("moodx.emptyText")} />}

      <AnimatePresence mode="wait">
        {lead && (
          <motion.section
            key={key}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[32px] border border-line p-6 md:p-10"
          >
            <div aria-hidden className="absolute inset-0 opacity-40" style={{ background: selected.map((id, i) => `radial-gradient(60% 80% at ${15 + i * 35}% ${30 + i * 20}%, ${MOOD_BY_ID[id].colors[0]}66, transparent 70%)`).join(", ") }} />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
              <div>
                <p className="eyebrow">{t("moodx.youFeel")}</p>
                <h2 className="mt-3 font-display text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] text-fg md:text-6xl">{labels.list(names)}</h2>
                <ul className="mt-5 space-y-2">
                  {selected.map((id) => (
                    <li key={id} className="flex items-start gap-3 text-soft">
                      <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg, ${MOOD_BY_ID[id].colors[0]}, ${MOOD_BY_ID[id].colors[1]})` }} />
                      <span><span className="font-semibold text-fg">{labels.mood(id).name}.</span> {labels.mood(id).line}</span>
                      {selected.length > 1 && (
                        <button type="button" onClick={() => toggle(id)} aria-label={t("moodx.removeMood", { mood: labels.mood(id).name })} className="ml-auto text-subtle hover:text-fg">
                          <X className="size-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <Link href={`/inspiration?mood=${lead.id}`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-lavender hover:underline">
                  {t("moodx.visual")} <ArrowRight className="size-4" />
                </Link>
              </div>
              <MoodPhotos mood={lead} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {error && <ErrorState message={error.message} onRetry={retry} />}

      {lead && (
        <div>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex flex-wrap gap-2">
              {TABS.map((k) => (
                <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{labels.category(k)}</Chip>
              ))}
            </div>
            <Button variant="outline" className="rounded-full bg-panel" onClick={() => setPageState({ key, page: (page % 5) + 1 })} disabled={loading}>
              <Shuffle /> {t("moodx.more")}
            </Button>
          </div>
          {loading ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-line/50" />)}
            </div>
          ) : (
            data && (
              <div className="space-y-14">
                {sections.map((k) => (
                  <section key={k}>
                    <SectionHeader eyebrow={labels.list(names)} title={t(`moodx.titles.${k}`)} />
                    <RecommendationGrid recs={data[k]} source="mood" empty={t("moodx.emptySource")} />
                  </section>
                ))}
                {data.errors.length ? <p className="text-xs text-subtle">{t("moodx.someFailed")} {data.errors.join(" · ")}</p> : null}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

/** Real photography for the mood (credited), from Pexels or Openverse. */
function MoodPhotos({ mood }: { mood: Mood }) {
  const t = useT();
  const { data } = useApi<{ items: PhotoDTO[] }>(`/api/inspiration?mood=${mood.id}&per=6&orientation=landscape`);
  const photos = (data?.items ?? []).slice(0, 3);
  return (
    <div className="grid grid-cols-3 gap-3" aria-label={t("inspiration.moodPhotos")}>
      {(photos.length ? photos : [null, null, null]).map((p, i) => (
        <figure key={p ? p.id : i} className={i === 0 ? "col-span-3 sm:col-span-2 sm:row-span-2" : "col-span-3 hidden sm:col-span-1 sm:block"}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-line/60">
            {p ? (
              <>
                <img src={p.thumb} alt={p.alt || t("inspiration.photoBy", { name: p.photographer ?? "—" })} loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />
                <figcaption className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-3 pb-2 pt-6 text-[10px] text-white/85">
                  {p.pageUrl ? <a href={p.pageUrl} target="_blank" rel="noreferrer" className="hover:underline">{t("inspiration.photoBy", { name: p.photographer ?? "—" })}</a> : t("inspiration.photoBy", { name: p.photographer ?? "—" })}
                  {" · "}{p.provider === "pexels" ? "Pexels" : `Openverse${p.license ? ` · ${p.license}` : ""}`}
                </figcaption>
              </>
            ) : (
              <span className="absolute inset-0 animate-pulse" />
            )}
          </div>
        </figure>
      ))}
    </div>
  );
}
