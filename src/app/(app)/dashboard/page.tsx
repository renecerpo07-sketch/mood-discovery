import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, CalendarHeart, Clapperboard, Dices, Disc3, Radar, Tv } from "lucide-react";
import { getUser } from "@/lib/supabase/server";
import { SectionHeader } from "@/components/layout/primitives";
import { Aurora } from "@/components/motion/backgrounds";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { Spotlight } from "@/components/motion/interactive";
import { ForYou, RecentDiscoveries, DashboardMoods, Greeting, SearchHero, Trending } from "./sections";

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Inicio" };

const CATEGORIES = [
  { href: "/music", label: "Música", text: "Canciones, artistas y álbumes", icon: Disc3 },
  { href: "/movies", label: "Cinema Room", text: "Cine de cualquier época", icon: Clapperboard },
  { href: "/series", label: "Series", text: "Historias por capítulos", icon: Tv },
  { href: "/books", label: "Bookshelf", text: "Por título, autor o tema", icon: BookOpen },
];

const SHORTCUTS = [
  { href: "/daily", label: "Daily Mood", text: "Una canción, una película, una serie y un libro para hoy.", icon: CalendarHeart },
  { href: "/radar", label: "Discovery Radar", text: "Tendencias, joyas ocultas y novedades.", icon: Radar },
  { href: "/surprise", label: "Surprise me", text: "Deja que el azar elija por ti.", icon: Dices },
];

export default async function DashboardPage() {
  const session = await getUser();
  if (!session) redirect("/login?next=/dashboard");
  const { supabase, user } = session;
  const [{ data: profile }, favs, cols, lastMood] = await Promise.all([
    supabase.from("profiles").select("display_name, onboarding_completed").eq("id", user.id).maybeSingle(),
    supabase.from("favorite_items").select("id", { count: "exact", head: true }),
    supabase.from("collections").select("id", { count: "exact", head: true }),
    supabase.from("mood_history").select("mood").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const name = profile?.display_name ?? (user.user_metadata?.full_name as string | undefined) ?? user.email?.split("@")[0] ?? "";

  return (
    <div className="space-y-20">
      <section className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-12 md:px-12 md:py-16">
        <Aurora intensity={0.4} />
        <div className="relative">
          <Reveal kind="fade" className="eyebrow !text-lavender">Tu MOOD</Reveal>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.045em] text-fg md:text-6xl">
            <Greeting name={name} />
          </h1>
          <p className="mt-3 text-[15px] text-soft">
            {favs.count ?? 0} guardados · {cols.count ?? 0} colecciones · ¿qué te apetece descubrir hoy?
          </p>
          <SearchHero />
          {!profile?.onboarding_completed && (
            <Link href="/onboarding" className="gradient-border mt-6 flex items-center justify-between gap-4 rounded-2xl bg-panel/80 px-6 py-5 transition hover:bg-panel">
              <span>
                <span className="block font-heading text-lg font-bold text-fg">Completa tu perfil cultural</span>
                <span className="text-sm text-soft">Dos minutos para que las recomendaciones empiecen a parecerse a ti.</span>
              </span>
              <ArrowRight className="shrink-0 text-lavender" />
            </Link>
          )}
        </div>
      </section>

      <section>
        <SectionHeader eyebrow="Mood actual" title="¿Cómo te sientes ahora?" />
        <DashboardMoods current={(lastMood.data?.mood as string | undefined) ?? null} />
      </section>

      <Stagger className="grid gap-4 md:grid-cols-3">
        {SHORTCUTS.map(({ href, label, text, icon: Icon }) => (
          <StaggerItem key={href} kind="fade-up">
            <Spotlight className="gradient-border h-full rounded-[24px] bg-panel">
              <Link href={href} className="group flex h-full flex-col p-6" data-cursor="card" data-cursor-label="OPEN">
                <Icon className="size-6 text-lavender" strokeWidth={1.5} />
                <p className="mt-8 font-heading text-xl font-bold text-fg">{label}</p>
                <p className="mt-1 text-sm text-soft">{text}</p>
                <ArrowRight className="mt-6 size-4 text-subtle transition-transform group-hover:translate-x-1 group-hover:text-fg" />
              </Link>
            </Spotlight>
          </StaggerItem>
        ))}
      </Stagger>

      <ForYou />

      <Trending />

      <RecentDiscoveries />

      <section>
        <SectionHeader eyebrow="Catálogos" title="Explora por mundo" />
        <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {CATEGORIES.map(({ href, label, text, icon: Icon }) => (
            <StaggerItem key={href} kind="scale">
              <Link href={href} className="group block rounded-2xl border border-line bg-panel p-5 transition-all hover:-translate-y-1 hover:border-violet/40" data-cursor="card" data-cursor-label="EXPLORE">
                <Icon className="size-5 text-soft transition-colors group-hover:text-lavender" strokeWidth={1.5} />
                <p className="mt-6 font-heading text-lg font-bold text-fg">{label}</p>
                <p className="text-[13px] text-soft">{text}</p>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}
