import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { featured } from "@/lib/services/catalog";
import { getUser } from "@/lib/supabase/server";
import { Logo } from "@/components/layout/primitives";
import { Rail } from "@/components/carousels/rail";
import { AppFooter } from "@/components/navigation/sidebar";
import { Hero } from "@/components/landing/hero";
import { MoodSequence, WorldsStory } from "@/components/landing/story";
import { Bento } from "@/components/landing/bento";
import { ImageReveal, ScrollProgress } from "@/components/motion/scroll";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { GlowButton } from "@/components/motion/glow-button";
import { Aurora } from "@/components/motion/backgrounds";
import { itemHref, type ContentItem } from "@/types/content";
import { getT } from "@/i18n/server";
import { LanguageMenu, ThemeMenu } from "@/components/providers/preferences";

const STEPS = ["01", "02", "03"];

// Per-user content (session cookie) and live catalog data.
export const dynamic = "force-dynamic";

/** Interleave lists so the hero mixes covers from every world. */
function mix(...lists: ContentItem[][]) {
  const out: ContentItem[] = [];
  const max = Math.max(...lists.map((l) => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (l[i]?.image) out.push(l[i]);
  return out;
}

export default async function Landing() {
  const [data, session, t] = await Promise.all([featured(), getUser(), getT()]);
  const signedIn = Boolean(session);
  const covers = mix(data.movies, data.music, data.books, data.series);
  const lead = data.movies.find((m) => m.backdrop) ?? data.series.find((m) => m.backdrop);

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas">
      <ScrollProgress />
      <header className="fixed inset-x-0 top-0 z-50 px-3">
        <nav className="glass mx-auto mt-3 flex h-14 max-w-[1240px] items-center justify-between rounded-full px-5 md:px-6" aria-label={t("common.a11y.mainNav")}>
          <Logo className="text-[22px]" />
          <ul className="hidden items-center gap-7 text-[14px] text-soft md:flex">
            <li><Link href="/discover" className="transition hover:text-fg">{t("nav.discover")}</Link></li>
            <li><Link href="/mood" className="transition hover:text-fg">{t("nav.mood")}</Link></li>
            <li><Link href="/inspiration" className="transition hover:text-fg">{t("nav.inspiration")}</Link></li>
            <li><Link href="/radar" className="transition hover:text-fg">{t("nav.radar")}</Link></li>
          </ul>
          <div className="flex items-center gap-1.5">
            <LanguageMenu compact />
            <ThemeMenu />
            {signedIn ? (
              <Link href="/dashboard" className="inline-flex h-9 items-center rounded-full bg-fg px-4 text-sm font-semibold text-canvas transition hover:bg-lavender">{t("home.eyebrow")}</Link>
            ) : (
              <>
                <Link href="/login" className="hidden h-9 items-center rounded-full px-4 text-sm text-soft transition hover:text-fg sm:inline-flex">{t("common.actions.signIn")}</Link>
                <Link href="/register" className="inline-flex h-9 items-center rounded-full bg-fg px-4 text-sm font-semibold text-canvas transition hover:bg-lavender">{t("common.actions.signUp")}</Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <Hero covers={covers} signedIn={signedIn} />

        <WorldsStory music={data.music} movies={data.movies} series={data.series} books={data.books} />

        {/* Horizontal experiences */}
        <section className="mx-auto max-w-[1320px] space-y-24 px-5 py-24 md:px-10">
          <Rail eyebrow={t("radarx.tabs.trending.label")} title={t("landingx.albums")} items={data.music.slice(0, 12)} wide />
          <Rail eyebrow={t("nav.cinema")} title={t("landingx.cinema")} items={data.movies.slice(0, 16)} />
          {lead?.backdrop && (
            <Link href={itemHref(lead)} className="group block" data-cursor="card" data-cursor-label="VIEW DETAILS">
              <ImageReveal src={lead.backdrop} alt="" from="center" className="h-[440px] md:h-[600px]" rounded="rounded-[32px]">
                <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/40 to-transparent" />
                <div className="absolute bottom-0 left-0 max-w-2xl p-8 md:p-14">
                  <p className="eyebrow !text-lavender">{t("landingx.featured")}</p>
                  <p className="mt-3 font-display text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-7xl">{lead.title}</p>
                  {lead.description && <p className="mt-4 line-clamp-2 text-sm text-soft md:text-base">{lead.description}</p>}
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-fg">
                    {t("landingx.seeSimilar")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </ImageReveal>
            </Link>
          )}
          <Rail eyebrow={t("radarx.tabs.gems.label")} title={t("landingx.series")} items={data.series.slice(0, 15)} />
          <Rail eyebrow={t("nav.bookshelf")} title={t("landingx.books")} items={data.books.slice(0, 15)} />
          {data.errors.length > 0 && data.movies.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-soft">{t("landingx.catalogsDown")}</p>
          )}
        </section>

        <MoodSequence />

        {/* Tools bento */}
        <section className="mx-auto max-w-[1320px] px-5 py-28 md:px-10">
          <Reveal kind="fade" className="eyebrow mb-3 !text-lavender">{t("landingx.tools")}</Reveal>
          <TextReveal as="h2" text={t("landingx.toolsTitle")} className="mb-12 max-w-3xl font-display text-4xl font-extrabold tracking-[-0.045em] text-fg md:text-6xl" />
          <Bento covers={covers.slice(3)} />
        </section>

        {/* How it works */}
        <section id="como-funciona" className="relative overflow-hidden border-y border-line bg-surface">
          <Aurora intensity={0.25} />
          <div className="relative mx-auto max-w-[1320px] px-5 py-28 md:px-10">
            <Reveal kind="fade" className="eyebrow mb-4 !text-lavender">{t("landingx.how")}</Reveal>
            <TextReveal as="h2" by="char" text={t("landingx.howTitle")} className="max-w-3xl font-display text-4xl font-extrabold tracking-[-0.045em] text-fg md:text-6xl" />
            <Stagger as="ol" className="mt-16 grid gap-10 md:grid-cols-3" stagger={0.15}>
              {STEPS.map((n) => (
                <StaggerItem as="li" key={n} kind="blur" className="border-t border-line pt-6">
                  <span className="gradient-text font-heading text-sm">{n}</span>
                  <p className="mt-4 font-heading text-xl font-bold text-fg">{t(`landingx.steps.s${n}.title`)}</p>
                  <p className="mt-2 text-sm leading-relaxed text-soft">{t(`landingx.steps.s${n}.text`)}</p>
                </StaggerItem>
              ))}
            </Stagger>
            <p className="mt-14 max-w-2xl text-xs leading-relaxed text-subtle">
              {t("landingx.engineNote")}
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden px-5 py-36 text-center md:px-10">
          <Aurora intensity={0.45} />
          <div className="relative">
            <TextReveal as="h2" text={t("landingx.cta")} gradientWords={[t("landingx.ctaAccent")]} className="mx-auto max-w-4xl font-display text-4xl font-extrabold tracking-[-0.045em] text-fg md:text-7xl" />
            <Reveal kind="blur" delay={0.2}>
              <p className="mx-auto mt-6 max-w-lg text-soft">{t("landingx.ctaText")}</p>
              <div className="mt-11 flex flex-wrap justify-center gap-3">
                <GlowButton href={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? t("landingx.explore") : t("landingx.createMine")} <ArrowRight className="size-4" />
                </GlowButton>
                <GlowButton href="/discover" variant="ghost">{t("landingx.noAccount")}</GlowButton>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
