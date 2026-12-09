/* eslint-disable @next/next/no-img-element -- user avatar from Supabase Storage or Google */
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getTasteContext } from "@/lib/database/taste";
import { fromSnapshot, type FavoriteRow, type HistoryRow } from "@/lib/database/repo";
import { top } from "@/lib/recommendations/profile";
import { THEME_LABEL, type Theme } from "@/lib/recommendations/taxonomy";
import { PageHeader, SectionHeader, Cover, EmptyState } from "@/components/layout/primitives";
import { DecadesChart, RankingBars, StatRow } from "@/components/charts/taste-charts";
import { Rail } from "@/components/carousels/rail";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABEL, itemHref } from "@/types/content";
import { Fingerprint, Pencil } from "lucide-react";
import { Aurora } from "@/components/motion/backgrounds";

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My Taste Profile" };

export default async function ProfilePage() {
  const session = await getUser();
  if (!session) redirect("/login?next=/profile");
  const { user } = session;
  const [taste, favRes, histRes, ratRes, profRes, colRes] = await Promise.all([
    getTasteContext(),
    session.supabase.from("favorite_items").select("*").eq("list", "favorite").order("created_at", { ascending: false }).limit(30),
    session.supabase.from("recommendation_history").select("*").order("created_at", { ascending: false }).limit(18),
    session.supabase.from("ratings").select("value"),
    session.supabase.from("profiles").select("display_name, username, avatar_url, bio").eq("id", user.id).maybeSingle(),
    session.supabase.from("collections").select("id", { count: "exact", head: true }),
  ]);
  const prof = profRes.data as { display_name: string | null; username: string | null; avatar_url: string | null; bio: string | null } | null;
  const name = prof?.display_name ?? (user.user_metadata?.full_name as string | undefined) ?? user.email?.split("@")[0] ?? "";
  const avatar = prof?.avatar_url ?? (user.user_metadata?.avatar_url as string | undefined) ?? null;
  const initials = name.split(/s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "M";
  const p = taste.profile!;
  const favorites = ((favRes.data ?? []) as FavoriteRow[]).map(fromSnapshot);
  const history = (histRes.data ?? []) as HistoryRow[];
  const ratings = (ratRes.data ?? []) as { value: string }[];

  const toData = (rec: Record<string, number>, labels?: Record<string, string>, n = 7) => top(rec, n, labels).map((d) => ({ label: d.label, value: d.value }));
  const themes = top(p.themes, 8).map((d) => ({ label: THEME_LABEL[d.key as Theme] ?? d.key, value: d.value }));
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
          <div className="size-24 shrink-0 overflow-hidden rounded-full border-2 border-white/10 md:size-28">
            {avatar ? (
              <img src={avatar} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="bg-mood-gradient grid size-full place-items-center font-heading text-3xl font-bold text-canvas">{initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-5xl">{name}</h1>
            <p className="mt-1 text-soft">{prof?.username ? `@${prof.username} · ` : ""}{user.email}</p>
            {prof?.bio && <p className="mt-3 max-w-xl text-sm text-soft">{prof.bio}</p>}
            <p className="mt-3 text-xs text-subtle">{favorites.length} favoritos · {colRes.count ?? 0} colecciones</p>
          </div>
          <Button nativeButton={false} variant="outline" className="rounded-full bg-panel" render={<Link href="/settings" />}>
            <Pencil /> Editar perfil
          </Button>
        </div>
      </section>

      <PageHeader eyebrow="My Taste Profile" title="Así suena, se ve y se lee tu gusto." lead="Tu perfil se construye con lo que guardas y valoras («Me encanta» pesa más que «Me gusta»; «No es para mí» resta). Se recalcula cada vez que interactúas." />

      <StatRow
        stats={[
          { label: "Favoritos", value: favorites.length },
          { label: "Me encanta", value: ratings.filter((r) => r.value === "love").length },
          { label: "Me gusta", value: ratings.filter((r) => r.value === "like").length },
          { label: "Descartados", value: ratings.filter((r) => r.value === "dislike").length },
        ]}
      />

      {empty ? (
        <EmptyState icon={Fingerprint} title="Tu perfil está en blanco" text="Completa el onboarding o empieza a valorar contenido para ver aquí tus gustos." action={<Button nativeButton={false} render={<Link href="/onboarding" />}>Crear mi perfil</Button>} />
      ) : (
        <>
          <section>
            <SectionHeader eyebrow="Atmósferas" title="Lo que te mueve" />
            <div className="grid gap-4 lg:grid-cols-2">
              <RankingBars title="Temáticas favoritas" data={themes} />
              <DecadesChart data={decades} />
            </div>
          </section>
          <section>
            <SectionHeader eyebrow="Géneros" title="Tus géneros por categoría" />
            <div className="grid gap-4 md:grid-cols-2">
              <RankingBars title="Géneros musicales" data={toData(p.genresByCategory.music, p.genreLabels)} />
              <RankingBars title="Géneros cinematográficos" data={toData(p.genresByCategory.movies, p.genreLabels)} />
              <RankingBars title="Tipos de series" data={toData(p.genresByCategory.series, p.genreLabels)} />
              <RankingBars title="Preferencias literarias" data={toData(p.genresByCategory.books, p.genreLabels)} />
            </div>
          </section>
          <section>
            <SectionHeader eyebrow="Creadores" title="Nombres que se repiten" />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <RankingBars title="Artistas" data={toData(p.creatorsByCategory.music, p.creatorLabels, 6)} />
              <RankingBars title="Directores" data={toData(p.creatorsByCategory.movies, p.creatorLabels, 6)} />
              <RankingBars title="Creadores de series" data={toData(p.creatorsByCategory.series, p.creatorLabels, 6)} />
              <RankingBars title="Autores" data={toData(p.creatorsByCategory.books, p.creatorLabels, 6)} />
            </div>
          </section>
        </>
      )}

      <Rail eyebrow="Favoritos" title="Contenidos favoritos" items={favorites} showCategory />

      {history.length > 0 && (
        <section>
          <SectionHeader eyebrow="Historial" title="Historial de descubrimientos" />
          <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={itemHref({ ref: h.item_ref, category: h.category })} className="flex items-center gap-4 p-3 hover:bg-line/20">
                  <Cover src={h.image_url} alt={h.title} category={h.category} className={h.category === "music" ? "aspect-square w-11" : "aspect-[2/3] w-11"} rounded="rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-fg">{h.title}</p>
                    <p className="line-clamp-1 text-xs text-subtle">{CATEGORY_LABEL[h.category]} · {h.explanation}</p>
                  </div>
                  <time className="shrink-0 text-xs text-subtle" dateTime={h.created_at}>{new Date(h.created_at).toLocaleDateString("es")}</time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
