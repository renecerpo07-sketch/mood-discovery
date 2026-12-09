import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, Clapperboard, Disc3, Fingerprint, Tv, UserRound } from "lucide-react";
import { getUser } from "@/lib/supabase/server";
import { UniversalSearch } from "@/components/search/universal-search";
import { SurpriseButton } from "@/components/modals/surprise-dialog";
import { SectionHeader } from "@/components/layout/primitives";
import { ForYou, RecentDiscoveries, DashboardMoods, Greeting } from "./sections";

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Inicio" };

const CATEGORIES = [
  { href: "/music", label: "Música", text: "Canciones, artistas y álbumes", icon: Disc3 },
  { href: "/movies", label: "Películas", text: "Cine de cualquier época", icon: Clapperboard },
  { href: "/series", label: "Series", text: "Historias por capítulos", icon: Tv },
  { href: "/books", label: "Libros", text: "Por título, autor o tema", icon: BookOpen },
];

export default async function DashboardPage() {
  const session = await getUser();
  if (!session) redirect("/login?next=/dashboard");
  const { supabase, user } = session;
  const [{ data: profile }, favs, cols, rats] = await Promise.all([
    supabase.from("profiles").select("display_name, onboarding_completed").eq("id", user.id).maybeSingle(),
    supabase.from("favorite_items").select("id", { count: "exact", head: true }),
    supabase.from("collections").select("id", { count: "exact", head: true }),
    supabase.from("ratings").select("id", { count: "exact", head: true }),
  ]);
  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "";

  return (
    <div className="space-y-16">
      <section>
                <h1 className="font-heading text-4xl font-extrabold tracking-[-0.04em] text-charcoal md:text-6xl">
          <Greeting name={name} />
        </h1>
        <p className="mt-3 text-[15px] text-mocha">¿Qué te apetece descubrir hoy?</p>
        <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
          <UniversalSearch className="flex-1" />
          <SurpriseButton className="h-12" />
        </div>
        {!profile?.onboarding_completed && (
          <Link href="/onboarding" className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-charcoal px-6 py-5 text-ivory transition-colors hover:bg-mocha">
            <span>
              <span className="block font-heading text-lg font-bold">Completa tu perfil cultural</span>
              <span className="text-sm text-sand">Dos minutos para que las recomendaciones empiecen a parecerse a ti.</span>
            </span>
            <ArrowRight className="shrink-0" />
          </Link>
        )}
      </section>

      <ForYou />

      <section>
        <SectionHeader eyebrow="Mood Explorer" title="¿Cómo te sientes?" />
        <DashboardMoods />
      </section>

      <section>
        <SectionHeader eyebrow="Catálogos" title="Explora por categoría" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {CATEGORIES.map(({ href, label, text, icon: Icon }) => (
            <Link key={href} href={href} className="group rounded-2xl border border-sand bg-paper p-5 transition-all hover:-translate-y-0.5 hover:border-taupe">
              <Icon className="size-5 text-mocha" strokeWidth={1.5} />
              <p className="mt-6 font-heading text-lg font-bold text-charcoal">{label}</p>
              <p className="text-[13px] text-mocha">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      <RecentDiscoveries />

      <section className="grid gap-3 md:grid-cols-2">
        <Link href="/universe" className="group flex items-center justify-between rounded-2xl border border-sand bg-paper p-6 hover:border-taupe">
          <div>
            <UserRound className="mb-4 size-5 text-mocha" strokeWidth={1.5} />
            <p className="font-heading text-xl font-bold text-charcoal">My Universe</p>
            <p className="text-sm text-mocha">{favs.count ?? 0} guardados · {cols.count ?? 0} colecciones</p>
          </div>
          <ArrowRight className="text-taupe transition-transform group-hover:translate-x-1" />
        </Link>
        <Link href="/profile" className="group flex items-center justify-between rounded-2xl border border-sand bg-paper p-6 hover:border-taupe">
          <div>
            <Fingerprint className="mb-4 size-5 text-mocha" strokeWidth={1.5} />
            <p className="font-heading text-xl font-bold text-charcoal">My Taste Profile</p>
            <p className="text-sm text-mocha">{rats.count ?? 0} valoraciones dando forma a tu perfil</p>
          </div>
          <ArrowRight className="text-taupe transition-transform group-hover:translate-x-1" />
        </Link>
      </section>
    </div>
  );
}
