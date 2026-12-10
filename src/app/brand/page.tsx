import Link from "next/link";
import { ArrowDownToLine, ArrowLeft } from "lucide-react";
import { MoodMark, Wordmark } from "@/components/brand/mood-mark";
import { BRAND } from "@/components/brand/geometry";
import { AppFooter } from "@/components/navigation/sidebar";
import { getT, pageMeta } from "@/i18n/server";

/** Rules carry <b>…</b> only; everything else is escaped. */
const rich = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!).replace(/&lt;b&gt;(.*?)&lt;\/b&gt;/g, '<b class="text-fg">$1</b>');

export const generateMetadata = () => pageMeta("brand.title", "brand.description");

const PALETTE: { name: string; hex: string; use: string }[] = [
  { name: "Canvas", hex: BRAND.canvas, use: "canvas" },
  { name: "Surface", hex: BRAND.surface, use: "surface" },
  { name: "Panel", hex: BRAND.panel, use: "panel" },
  { name: "Line", hex: BRAND.line, use: "line" },
  { name: "Violet", hex: BRAND.violet, use: "violet" },
  { name: "Pink", hex: BRAND.pink, use: "pink" },
  { name: "Lavender", hex: BRAND.lavender, use: "lavender" },
  { name: "Text", hex: BRAND.fg, use: "text" },
  { name: "Muted", hex: BRAND.soft, use: "muted" },
];

const FILES = [
  { href: "/brand/mood-mark.svg", label: "markDark", bg: "bg-canvas" },
  { href: "/brand/mood-mark-inverse.svg", label: "markLight", bg: "bg-fg" },
  { href: "/brand/mood-app-icon.svg", label: "icon", bg: "bg-panel" },
  { href: "/brand/mood-app-icon-light.svg", label: "iconLight", bg: "bg-panel" },
];

export default async function BrandPage() {
  const t = await getT();
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-6 md:px-10">
        <Link href="/" className="group inline-flex text-[24px]" aria-label={t("common.a11y.home")}>
          <Wordmark />
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-soft hover:text-fg">
          <ArrowLeft className="size-4" /> {t("brand.back")}
        </Link>
      </header>

      <main className="mx-auto max-w-[1240px] px-5 pb-24 md:px-10">
        <section className="grid gap-12 border-b border-line py-16 md:grid-cols-[1.1fr_1fr] md:items-center md:py-24">
          <div>
            <p className="eyebrow">{t("brand.title")}</p>
            <h1 className="mt-4 text-balance font-heading text-5xl font-extrabold tracking-[-0.045em] text-fg md:text-7xl">{t("brand.hero")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">
              {t("brand.heroText")}
            </p>
          </div>
          <div className="flex aspect-square items-center justify-center rounded-[2rem] border border-line bg-panel">
            <MoodMark className="w-1/2" title={t("brand.markTitle")} />
          </div>
        </section>

        <section className="grid gap-10 border-b border-line py-16 md:grid-cols-[280px_1fr]">
          <div>
            <p className="eyebrow">{t("brand.logo")}</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-fg">M◯◯D</h2>
            <p className="mt-3 text-sm leading-relaxed text-soft">
              {t("brand.logoText")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex h-56 items-center justify-center rounded-2xl border border-line bg-panel">
              <span className="group text-7xl"><Wordmark /></span>
            </div>
            <div className="flex h-56 items-center justify-center rounded-2xl bg-fg">
              <span className="group text-7xl"><Wordmark tone="inverse" /></span>
            </div>
          </div>
        </section>

        <section className="border-b border-line py-16">
          <p className="eyebrow">{t("brand.palette")}</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-fg">Nocturne</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-9">
            {PALETTE.map((c) => (
              <li key={c.name} className="overflow-hidden rounded-2xl border border-line bg-panel">
                <div className="h-32" style={{ background: c.hex }} />
                <div className="p-4">
                  <p className="font-heading font-bold text-fg">{c.name}</p>
                  <p className="font-mono text-xs text-subtle">{c.hex}</p>
                  <p className="mt-2 text-xs leading-relaxed text-soft">{t(`brand.use.${c.use}`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-10 border-b border-line py-16 md:grid-cols-2">
          <div>
            <p className="eyebrow">{t("brand.headings")}</p>
            <p className="mt-4 font-heading text-5xl font-extrabold tracking-[-0.04em] text-fg">Manrope</p>
            <p className="mt-2 text-sm text-soft">{t("brand.headingsText")}</p>
          </div>
          <div>
            <p className="eyebrow">{t("brand.body")}</p>
            <p className="mt-4 font-sans text-5xl text-fg">DM Sans</p>
            <p className="mt-2 text-sm text-soft">{t("brand.bodyText")}</p>
          </div>
        </section>

        <section className="grid gap-10 border-b border-line py-16 md:grid-cols-[280px_1fr]">
          <div>
            <p className="eyebrow">{t("brand.usage")}</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-fg">{t("brand.rules")}</h2>
          </div>
          <ul className="grid gap-x-10 gap-y-4 text-sm leading-relaxed text-soft sm:grid-cols-2">
            <li dangerouslySetInnerHTML={{ __html: rich(t("brand.r.space")) }} />
            <li dangerouslySetInnerHTML={{ __html: rich(t("brand.r.size")) }} />
            <li dangerouslySetInnerHTML={{ __html: rich(t("brand.r.bg")) }} />
            <li dangerouslySetInnerHTML={{ __html: rich(t("brand.r.accent")) }} />
            <li dangerouslySetInnerHTML={{ __html: rich(t("brand.r.colors")) }} />
            <li dangerouslySetInnerHTML={{ __html: rich(t("brand.r.shape")) }} />
          </ul>
        </section>

        <section className="py-16">
          <p className="eyebrow">{t("brand.files")}</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-fg">{t("brand.downloads")}</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FILES.map((f) => (
              <li key={f.href}>
                <a href={f.href} download className="group block overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-subtle">
                  <div className={`flex h-40 items-center justify-center ${f.bg}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVGs */}
                    <img src={f.href} alt="" className="h-24 w-24" />
                  </div>
                  <div className="flex items-center justify-between p-4 text-sm text-fg">
                    {t(`brand.file.${f.label}`)}
                    <ArrowDownToLine className="size-4 text-subtle group-hover:text-fg" />
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
