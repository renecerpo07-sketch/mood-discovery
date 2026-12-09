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
import { Fingerprint } from "lucide-react";

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My Taste Profile" };

export default async function ProfilePage() {
  const session = await getUser();
  if (!session) redirect("/login?next=/profile");
  const [taste, favRes, histRes, ratRes] = await Promise.all([
    getTasteContext(),
    session.supabase.from("favorite_items").select("*").eq("list", "favorite").order("created_at", { ascending: false }).limit(30),
    session.supabase.from("recommendation_history").select("*").order("created_at", { ascending: false }).limit(18),
    session.supabase.from("ratings").select("value"),
  ]);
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
          <ul className="divide-y divide-sand rounded-2xl border border-sand bg-paper">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={itemHref({ ref: h.item_ref, category: h.category })} className="flex items-center gap-4 p-3 hover:bg-sand/20">
                  <Cover src={h.image_url} alt={h.title} category={h.category} className={h.category === "music" ? "aspect-square w-11" : "aspect-[2/3] w-11"} rounded="rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-charcoal">{h.title}</p>
                    <p className="line-clamp-1 text-xs text-taupe">{CATEGORY_LABEL[h.category]} · {h.explanation}</p>
                  </div>
                  <time className="shrink-0 text-xs text-taupe" dateTime={h.created_at}>{new Date(h.created_at).toLocaleDateString("es")}</time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
