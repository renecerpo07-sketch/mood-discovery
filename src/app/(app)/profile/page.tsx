/* eslint-disable @next/next/no-img-element -- user avatar from Supabase Storage or Google */
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getTasteContext } from "@/lib/database/taste";
import { fromSnapshot, type FavoriteRow, type HistoryRow } from "@/lib/database/repo";
import { top } from "@/lib/recommendations/profile";
import { MOOD_BY_ID, isMoodId } from "@/lib/recommendations/moods";
import { PageHeader, SectionHeader, Cover, EmptyState } from "@/components/layout/primitives";
import { DecadesChart, RankingBars, StatRow } from "@/components/charts/taste-charts";
import { Rail } from "@/components/carousels/rail";
import { Button } from "@/components/ui/button";
import { itemHref } from "@/types/content";
import { Fingerprint, Pencil } from "lucide-react";
import { getT, pageMeta } from "@/i18n/server";
import { Aurora } from "@/components/motion/backgrounds";

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

export const generateMetadata = () => pageMeta("nav.profile");

export default async function ProfilePage() {
  const session = await getUser();
  if (!session) redirect("/login?next=/profile");
  const { user } = session;
  const t = await getT();
  const [taste, favRes, histRes, ratRes, profRes, colRes] = await Promise.all([
    getTasteContext(),
    session.supabase.from("favorite_items").select("*").eq("list", "favorite").order("created_at", { ascending: false }).limit(30),
    session.supabase.from("recommendation_history").select("*").order("created_at", { ascending: false }).limit(18),
    session.supabase.from("ratings").select("value"),
    session.supabase.from("profiles").select("display_name, username, avatar_url, bio").eq("id", user.id).maybeSingle(),
    session.supabase.from("collections").select("id", { count: "exact", head: true }),
  ]);
  // Mood + visual taste (tables from the preferences migration; empty if it has not run yet).
  const [moodRes, imgRes, visRes] = await Promise.all([
    session.supabase.from("mood_history").select("mood").order("created_at", { ascending: false }).limit(300),
    session.supabase.from("saved_images").select("id, thumb_url, image_url, alt, aesthetic, photographer, provider").order("created_at", { ascending: false }).limit(24),
    session.supabase.from("user_preferences").select("visual").maybeSingle(),
  ]);
  const moodCounts = new Map<string, number>();
  for (const r of (moodRes.data ?? []) as { mood: string }[]) moodCounts.set(r.mood, (moodCounts.get(r.mood) ?? 0) + 1);
  const topMoods = [...moodCounts.entries()].filter(([m]) => isMoodId(m)).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const images = (imgRes.data ?? []) as { id: string; thumb_url: string | null; image_url: string; alt: string | null; aesthetic: string | null; photographer: string | null; provider: string }[];
  const visual = ((visRes.data as { visual?: { aesthetics?: string[]; colors?: string[] } } | null)?.visual ?? {}) as { aesthetics?: string[]; colors?: string[] };
  const prof = profRes.data as { display_name: string | null; username: string | null; avatar_url: string | null; bio: string | null } | null;
  const name = prof?.display_name ?? (user.user_metadata?.full_name as string | undefined) ?? user.email?.split("@")[0] ?? "";
  const avatar = prof?.avatar_url ?? (user.user_metadata?.avatar_url as string | undefined) ?? null;
  const initials = name.split(/s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "M";
  const p = taste.profile!;
  const favorites = ((favRes.data ?? []) as FavoriteRow[]).map(fromSnapshot);
  const history = (histRes.data ?? []) as HistoryRow[];
  const ratings = (ratRes.data ?? []) as { value: string }[];

  const toData = (rec: Record<string, number>, labels?: Record<string, string>, n = 7) => top(rec, n, labels).map((d) => ({ label: d.label, value: d.value }));
  const themes = top(p.themes, 8).map((d) => ({ label: t.has(`themes.${d.key}`) ? t(`themes.${d.key}`) : d.key, value: d.value }));
  const decades = Object.entries(p.decades)
    .filter(([, v]) => v > 0)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([k, v]) => ({ label: `${k.slice(-2)}s`, value: v }));
  const empty = p.signals === 0 && !themes.length;

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-[32px] border border-line bg-surface p-6 md:p-10">
        <Aurora intensity={0.35} />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
          <div className="size-24 shrink-0 overflow-hidden rounded-full border-2 border-veil-10 md:size-28">
            {avatar ? (
              <img src={avatar} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="bg-mood-gradient grid size-full place-items-center font-heading text-3xl font-bold text-on-tone">{initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-5xl">{name}</h1>
            <p className="mt-1 text-soft">{prof?.username ? `@${prof.username} · ` : ""}{user.email}</p>
            {prof?.bio && <p className="mt-3 max-w-xl text-sm text-soft">{prof.bio}</p>}
            <p className="mt-3 text-xs text-subtle">{t("profile.counts", { favorites: favorites.length, collections: colRes.count ?? 0 })}</p>
          </div>
          <Button nativeButton={false} variant="outline" className="rounded-full bg-panel" render={<Link href="/settings" />}>
            <Pencil /> {t("profile.edit")}
          </Button>
        </div>
      </section>

      <PageHeader eyebrow={t("nav.profile")} title={t("pages.profile.title")} lead={t("pages.profile.lead")} />

      <StatRow
        stats={[
          { label: t("profile.stats.favorites"), value: favorites.length },
          { label: t("profile.stats.love"), value: ratings.filter((r) => r.value === "love").length },
          { label: t("profile.stats.like"), value: ratings.filter((r) => r.value === "like").length },
          { label: t("profile.stats.dislike"), value: ratings.filter((r) => r.value === "dislike").length },
        ]}
      />

      {empty ? (
        <EmptyState icon={Fingerprint} title={t("profile.emptyTitle")} text={t("profile.emptyText")} action={<Button nativeButton={false} render={<Link href="/onboarding" />}>{t("profile.create")}</Button>} />
      ) : (
        <>
          <section>
            <SectionHeader eyebrow={t("profile.atmospheres")} title={t("profile.moves")} />
            <div className="grid gap-4 lg:grid-cols-2">
              <RankingBars title={t("profile.themes")} data={themes} />
              <DecadesChart data={decades} />
            </div>
          </section>
          <section>
            <SectionHeader eyebrow={t("profile.genres")} title={t("profile.genresTitle")} />
            <div className="grid gap-4 md:grid-cols-2">
              <RankingBars title={t("profile.g.music")} data={toData(p.genresByCategory.music, p.genreLabels)} />
              <RankingBars title={t("profile.g.movies")} data={toData(p.genresByCategory.movies, p.genreLabels)} />
              <RankingBars title={t("profile.g.series")} data={toData(p.genresByCategory.series, p.genreLabels)} />
              <RankingBars title={t("profile.g.books")} data={toData(p.genresByCategory.books, p.genreLabels)} />
            </div>
          </section>
          <section>
            <SectionHeader eyebrow={t("profile.creators")} title={t("profile.creatorsTitle")} />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <RankingBars title={t("profile.c.music")} data={toData(p.creatorsByCategory.music, p.creatorLabels, 6)} />
              <RankingBars title={t("profile.c.movies")} data={toData(p.creatorsByCategory.movies, p.creatorLabels, 6)} />
              <RankingBars title={t("profile.c.series")} data={toData(p.creatorsByCategory.series, p.creatorLabels, 6)} />
              <RankingBars title={t("profile.c.books")} data={toData(p.creatorsByCategory.books, p.creatorLabels, 6)} />
            </div>
          </section>
        </>
      )}

      <section>
        <SectionHeader eyebrow={t("profile.moodsEyebrow")} title={t("profile.moodsTitle")} />
        {topMoods.length ? (
          <div className="flex flex-wrap gap-3">
            {topMoods.map(([id, n]) => {
              const m = MOOD_BY_ID[id as keyof typeof MOOD_BY_ID];
              return (
                <Link key={id} href={`/mood?m=${id}`} className="relative overflow-hidden rounded-2xl border border-line px-5 py-4 transition hover:border-violet">
                  <span aria-hidden className="absolute inset-0 opacity-30" style={{ background: `linear-gradient(135deg, ${m.colors[0]}, ${m.colors[1]})` }} />
                  <span className="relative block font-heading text-lg font-bold text-fg">{t(`moods.${id}.name`)}</span>
                  <span className="relative block text-xs text-soft">{t("profile.moodTimes", { count: n })}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-soft">{t("profile.moodsEmpty")} <Link href="/mood" className="font-semibold text-lavender hover:underline">{t("nav.mood")}</Link></p>
        )}
      </section>

      <section>
        <SectionHeader eyebrow={t("profile.visualEyebrow")} title={t("profile.visualTitle")} />
        {visual.aesthetics?.length || visual.colors?.length ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {(visual.aesthetics ?? []).map((a) => <span key={a} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-fg">{t(`inspiration.aesthetics.${a}`)}</span>)}
            {(visual.colors ?? []).map((c) => <span key={c} className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-soft">{t(`inspiration.colors.${c}`)}</span>)}
          </div>
        ) : null}
        {images.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {images.slice(0, 12).map((img) => (
              <Link key={img.id} href="/universe" className="aspect-square overflow-hidden rounded-xl bg-line/60">
                <img src={img.thumb_url ?? img.image_url} alt={img.alt ?? ""} loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition hover:scale-105" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-soft">{t("profile.visualEmpty")} <Link href="/inspiration" className="font-semibold text-lavender hover:underline">{t("nav.inspiration")}</Link> · <Link href="/settings" className="font-semibold text-lavender hover:underline">{t("nav.settings")}</Link></p>
        )}
      </section>

      <Rail eyebrow={t("profile.stats.favorites")} title={t("profile.favorites")} items={favorites} showCategory />

      {history.length > 0 && (
        <section>
          <SectionHeader eyebrow={t("dashboard.history")} title={t("profile.history")} />
          <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={itemHref({ ref: h.item_ref, category: h.category })} className="flex items-center gap-4 p-3 hover:bg-line/20">
                  <Cover src={h.image_url} alt={h.title} category={h.category} className={h.category === "music" ? "aspect-square w-11" : "aspect-[2/3] w-11"} rounded="rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-fg">{h.title}</p>
                    <p className="line-clamp-1 text-xs text-subtle">{t(`common.categories.${h.category}`)} · {h.explanation}</p>
                  </div>
                  <time className="shrink-0 text-xs text-subtle" dateTime={h.created_at}>{new Date(h.created_at).toLocaleDateString(t.locale === "zh" ? "zh-CN" : t.locale)}</time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
