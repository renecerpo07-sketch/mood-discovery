/* eslint-disable @next/next/no-img-element -- catalog provider images */
import Link from "next/link";
import { ArrowRight, BookOpen, Clapperboard, Disc3, Tv } from "lucide-react";
import { featured } from "@/lib/services/catalog";
import { getUser } from "@/lib/supabase/server";
import { MOODS } from "@/lib/recommendations/moods";
import { Logo, Cover } from "@/components/layout/primitives";
import { UniversalSearch } from "@/components/search/universal-search";
import { Rail } from "@/components/carousels/rail";
import { AppFooter } from "@/components/navigation/sidebar";
import { HeroReveal } from "@/components/layout/hero-reveal";
import { Button } from "@/components/ui/button";
import { itemHref } from "@/types/content";


const CATEGORIES = [
  { href: "/music", label: "Música", n: "01", text: "Canciones, artistas y álbumes de todo el mundo.", icon: Disc3 },
  { href: "/movies", label: "Películas", n: "02", text: "Del clásico en blanco y negro al estreno de este viernes.", icon: Clapperboard },
  { href: "/series", label: "Series", n: "03", text: "Historias largas para quedarse a vivir en ellas.", icon: Tv },
  { href: "/books", label: "Libros", n: "04", text: "Por título, autor, ISBN, temática o editorial.", icon: BookOpen },
];

const STEPS = [
  { n: "I", title: "Dinos qué te gusta", text: "Una canción, una película, una serie o un libro. O simplemente cómo te sientes hoy." },
  { n: "II", title: "MOOD encuentra conexiones", text: "Comparamos géneros, temáticas, creadores, épocas e idiomas en catálogos reales y puntuamos la similitud." },
  { n: "III", title: "Descubre con contexto", text: "Cada recomendación te dice por qué aparece: muy parecido, similar, relacionado o un desvío inesperado." },
];

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

export default async function Landing() {
  const [data, session] = await Promise.all([featured(), getUser()]);
  const posters = data.movies.filter((m) => m.image).slice(0, 7);
  const lead = data.movies.find((m) => m.backdrop);
  const signedIn = Boolean(session);

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-40 border-b border-transparent bg-ivory/80 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 md:px-10" aria-label="Principal">
          <Logo />
          <ul className="hidden items-center gap-8 text-[14px] text-mocha md:flex">
            <li><Link href="/discover" className="hover:text-charcoal">Descubrir</Link></li>
            <li><Link href="/mood" className="hover:text-charcoal">Mood Explorer</Link></li>
            <li><Link href="/discover/cross" className="hover:text-charcoal">Cross Discovery</Link></li>
            <li><a href="#como-funciona" className="hover:text-charcoal">Cómo funciona</a></li>
          </ul>
          <div className="flex items-center gap-2">
            {signedIn ? (
              <Button nativeButton={false} className="h-9 rounded-full px-4" render={<Link href="/dashboard" />}>Mi dashboard</Button>
            ) : (
              <>
                <Button nativeButton={false} variant="ghost" className="h-9 rounded-full px-4" render={<Link href="/login" />}>Entrar</Button>
                <Button nativeButton={false} className="h-9 rounded-full px-4" render={<Link href="/register" />}>Crear cuenta</Button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        {/* HERO */}
        <section className="mx-auto grid max-w-[1320px] gap-12 px-5 pb-20 pt-12 md:px-10 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:items-center">
          <HeroReveal>
            <p className="eyebrow mb-6">Plataforma de descubrimiento cultural</p>
            <h1 className="text-balance font-heading text-[clamp(3rem,7.5vw,7rem)] font-extrabold leading-[0.9] tracking-[-0.055em] text-charcoal">
              Find what feels <span className="italic text-mocha">like you.</span>
            </h1>
            <p className="mt-7 max-w-lg text-[17px] leading-relaxed text-mocha">
              Música, películas, series y libros conectados por lo que de verdad te gusta y por cómo te sientes. Sin algoritmos opacos: cada recomendación explica su porqué.
            </p>
            <UniversalSearch size="lg" className="mt-10 max-w-xl" />
            <div className="mt-5 flex flex-wrap gap-2 text-[13px] text-taupe">
              <span>Prueba:</span>
              {["Lost in Translation", "Rosalía", "Normal People", "Pedro Páramo"].map((s) => (
                <Link key={s} href={`/discover?q=${encodeURIComponent(s)}`} className="underline decoration-sand underline-offset-4 hover:text-charcoal">{s}</Link>
              ))}
            </div>
          </HeroReveal>

          {posters.length >= 5 ? (
            <HeroReveal delay={0.15} className="relative h-[460px] md:h-[560px]" aria-hidden>
              {posters.slice(0, 5).map((p, i) => {
                const pos = [
                  "left-[4%] top-[6%] w-[38%] rotate-[-4deg]",
                  "left-[34%] top-0 w-[36%] z-10 rotate-[2deg]",
                  "right-0 top-[12%] w-[32%] rotate-[5deg]",
                  "left-[14%] bottom-0 w-[34%] z-20 rotate-[3deg]",
                  "right-[8%] bottom-[4%] w-[36%] rotate-[-3deg]",
                ][i];
                return (
                  <Link key={p.ref} href={itemHref(p)} tabIndex={-1} className={`group absolute ${pos} transition-transform duration-700 hover:z-30 hover:-translate-y-2 hover:rotate-0`}>
                    <Cover src={p.image} alt={p.title} category="movies" priority className="aspect-[2/3] shadow-[0_40px_70px_-30px_rgba(41,40,36,0.55)] ring-1 ring-charcoal/10" />
                  </Link>
                );
              })}
            </HeroReveal>
          ) : (
            <div className="hidden h-[460px] items-center justify-center rounded-3xl bg-charcoal p-10 lg:flex">
              <p className="font-heading text-5xl font-extrabold leading-[0.95] tracking-tight text-ivory">Música.<br />Cine.<br />Series.<br /><span className="text-taupe">Libros.</span></p>
            </div>
          )}
        </section>

        {/* CATEGORIES */}
        <section className="border-y border-sand bg-paper">
          <div className="mx-auto grid max-w-[1320px] md:grid-cols-4">
            {CATEGORIES.map(({ href, label, n, text, icon: Icon }) => (
              <Link key={href} href={href} className="group relative border-b border-sand px-5 py-10 transition-colors last:border-b-0 hover:bg-ivory md:border-b-0 md:border-r md:px-8 md:last:border-r-0">
                <span className="font-heading text-xs tabular-nums text-taupe">{n}</span>
                <Icon className="mt-8 size-6 text-mocha" strokeWidth={1.4} />
                <p className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-charcoal">{label}</p>
                <p className="mt-2 max-w-[16rem] text-sm text-mocha">{text}</p>
                <ArrowRight className="absolute right-6 top-10 size-4 text-taupe transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </section>

        {/* MOODS */}
        <section className="mx-auto max-w-[1320px] px-5 py-24 md:px-10">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow mb-4">Mood Explorer</p>
              <h2 className="text-balance font-heading text-4xl font-extrabold tracking-[-0.04em] text-charcoal md:text-5xl">Empieza por cómo te sientes.</h2>
              <p className="mt-5 max-w-md text-mocha">Elige un estado de ánimo y MOOD reúne música, películas, series y libros que lo acompañan.</p>
            </div>
            <div className="flex flex-wrap content-start gap-2.5">
              {MOODS.map((m) => (
                <Link key={m.id} href={`/mood?m=${m.id}`} className="group inline-flex items-baseline gap-3 rounded-full border border-sand bg-paper px-5 py-3 transition-all hover:-translate-y-0.5 hover:border-charcoal hover:bg-charcoal">
                  <span className="font-heading text-lg font-bold text-charcoal group-hover:text-ivory">{m.label}</span>
                  <span className="hidden text-xs text-taupe group-hover:text-sand md:inline">{m.line}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURED */}
        <section className="mx-auto max-w-[1320px] space-y-16 px-5 pb-24 md:px-10">
          {lead?.backdrop && (
            <Link href={itemHref(lead)} className="group relative block overflow-hidden rounded-3xl">
              <img src={lead.backdrop} alt="" className="h-[420px] w-full object-cover transition-transform duration-[1.5s] group-hover:scale-[1.02] md:h-[520px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/30 to-transparent" />
              <div className="absolute bottom-0 left-0 max-w-2xl p-8 md:p-12">
                <p className="eyebrow !text-sand">Destacado de la semana</p>
                <p className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-ivory md:text-6xl">{lead.title}</p>
                {lead.description && <p className="mt-4 line-clamp-2 text-sm text-sand md:text-base">{lead.description}</p>}
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-ivory">Ver ficha y similares <ArrowRight className="size-4" /></span>
              </div>
            </Link>
          )}
          <Rail eyebrow="Recomendaciones destacadas" title="Películas en tendencia" items={data.movies.slice(1, 16)} />
          <Rail eyebrow="Descubrimientos" title="Series mejor valoradas" items={data.series.slice(0, 15)} />
          <Rail eyebrow="Novedades" title="Álbumes recién publicados" items={data.music.slice(0, 10)} />
          <Rail eyebrow="Para leer" title="Literatura reciente en español" items={data.books.slice(0, 15)} />
          {data.errors.length > 0 && data.movies.length === 0 && (
            <p className="rounded-2xl border border-dashed border-sand p-6 text-center text-sm text-mocha">Los catálogos no están disponibles en este momento. Vuelve a intentarlo más tarde.</p>
          )}
        </section>

        {/* HOW IT WORKS */}
        <section id="como-funciona" className="bg-charcoal text-ivory">
          <div className="mx-auto max-w-[1320px] px-5 py-24 md:px-10">
            <p className="eyebrow !text-taupe mb-4">Cómo funciona</p>
            <h2 className="max-w-3xl text-balance font-heading text-4xl font-extrabold tracking-[-0.04em] md:text-5xl">Recomendaciones que se explican solas.</h2>
            <ol className="mt-16 grid gap-10 md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n} className="border-t border-mocha pt-6">
                  <span className="font-heading text-sm text-taupe">{s.n}</span>
                  <p className="mt-4 font-heading text-xl font-bold">{s.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-sand">{s.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-14 max-w-2xl text-xs leading-relaxed text-taupe">
              El motor de MOOD funciona con reglas transparentes sobre metadatos públicos de cada catálogo. No es un modelo de inteligencia artificial y no utiliza contenido protegido para entrenar modelos.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1320px] px-5 py-28 text-center md:px-10">
          <h2 className="mx-auto max-w-3xl text-balance font-heading text-4xl font-extrabold tracking-[-0.04em] text-charcoal md:text-6xl">Tu universo cultural, en un solo lugar.</h2>
          <p className="mx-auto mt-5 max-w-lg text-mocha">Guarda favoritos, crea colecciones, valora lo que descubres y deja que tu perfil afine cada recomendación.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button nativeButton={false} className="h-12 rounded-full px-7 text-[15px]" render={<Link href={signedIn ? "/dashboard" : "/register"} />}>
              {signedIn ? "Ir a mi dashboard" : "Crear mi cuenta"} <ArrowRight />
            </Button>
            <Button nativeButton={false} variant="outline" className="h-12 rounded-full bg-paper px-7 text-[15px]" render={<Link href="/discover" />}>Explorar sin cuenta</Button>
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
