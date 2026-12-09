import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownToLine, ArrowLeft } from "lucide-react";
import { MoodMark, Wordmark } from "@/components/brand/mood-mark";
import { BRAND } from "@/components/brand/geometry";
import { AppFooter } from "@/components/navigation/sidebar";

export const metadata: Metadata = {
  title: "Identidad de marca",
  description: "El símbolo, el logotipo, la paleta y la tipografía de MOOD.",
};

const PALETTE: { name: string; hex: string; use: string; dark?: boolean }[] = [
  { name: "Ivory", hex: BRAND.ivory, use: "Fondo principal. El papel de MOOD." },
  { name: "Sand", hex: BRAND.sand, use: "Bordes, separadores, estados vacíos." },
  { name: "Taupe", hex: BRAND.taupe, use: "Texto secundario, iconos en reposo." },
  { name: "Mocha", hex: BRAND.mocha, use: "Acento: la intersección del símbolo.", dark: true },
  { name: "Charcoal", hex: BRAND.charcoal, use: "Texto, trazos del símbolo, botones.", dark: true },
];

const FILES = [
  { href: "/brand/mood-mark.svg", label: "Símbolo · oscuro", bg: "bg-paper" },
  { href: "/brand/mood-mark-light.svg", label: "Símbolo · claro", bg: "bg-charcoal" },
  { href: "/brand/mood-app-icon.svg", label: "Icono de app", bg: "bg-paper" },
  { href: "/brand/mood-app-icon-dark.svg", label: "Icono de app · oscuro", bg: "bg-paper" },
];

export default function BrandPage() {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-6 md:px-10">
        <Link href="/" className="group inline-flex text-[24px]" aria-label="MOOD, inicio">
          <Wordmark />
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-mocha hover:text-charcoal">
          <ArrowLeft className="size-4" /> Volver
        </Link>
      </header>

      <main className="mx-auto max-w-[1240px] px-5 pb-24 md:px-10">
        <section className="grid gap-12 border-b border-sand py-16 md:grid-cols-[1.1fr_1fr] md:items-center md:py-24">
          <div>
            <p className="eyebrow">Identidad de marca</p>
            <h1 className="mt-4 text-balance font-heading text-5xl font-extrabold tracking-[-0.045em] text-charcoal md:text-7xl">Intersección.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mocha">
              Dos círculos del mismo tamaño: lo que sientes y lo que descubres. Donde se cruzan está MOOD. La intersección es la única forma rellena de la marca y
              siempre lleva el acento Mocha.
            </p>
          </div>
          <div className="flex aspect-square items-center justify-center rounded-[2rem] border border-sand bg-paper">
            <MoodMark className="w-1/2" title="Símbolo de MOOD" />
          </div>
        </section>

        <section className="grid gap-10 border-b border-sand py-16 md:grid-cols-[280px_1fr]">
          <div>
            <p className="eyebrow">Logotipo</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-charcoal">M◯◯D</h2>
            <p className="mt-3 text-sm leading-relaxed text-mocha">
              Manrope ExtraBold con interletrado −4 %. La doble O es el propio símbolo: el grosor del anillo iguala el trazo de la tipografía.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex h-56 items-center justify-center rounded-2xl border border-sand bg-paper">
              <span className="group text-7xl"><Wordmark /></span>
            </div>
            <div className="flex h-56 items-center justify-center rounded-2xl bg-charcoal">
              <span className="group text-7xl"><Wordmark tone="light" /></span>
            </div>
          </div>
        </section>

        <section className="border-b border-sand py-16">
          <p className="eyebrow">Paleta</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-charcoal">Warm Editorial Minimalism</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {PALETTE.map((c) => (
              <li key={c.name} className="overflow-hidden rounded-2xl border border-sand bg-paper">
                <div className="h-32" style={{ background: c.hex }} />
                <div className="p-4">
                  <p className="font-heading font-bold text-charcoal">{c.name}</p>
                  <p className="font-mono text-xs text-taupe">{c.hex}</p>
                  <p className="mt-2 text-xs leading-relaxed text-mocha">{c.use}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-10 border-b border-sand py-16 md:grid-cols-2">
          <div>
            <p className="eyebrow">Titulares</p>
            <p className="mt-4 font-heading text-5xl font-extrabold tracking-[-0.04em] text-charcoal">Manrope</p>
            <p className="mt-2 text-sm text-mocha">ExtraBold 800 para titulares y logotipo; Bold 700 para secciones.</p>
          </div>
          <div>
            <p className="eyebrow">Texto</p>
            <p className="mt-4 font-sans text-5xl text-charcoal">DM Sans</p>
            <p className="mt-2 text-sm text-mocha">Regular 400 y Medium 500 para lectura, interfaz y datos.</p>
          </div>
        </section>

        <section className="grid gap-10 border-b border-sand py-16 md:grid-cols-[280px_1fr]">
          <div>
            <p className="eyebrow">Uso</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-charcoal">Reglas</h2>
          </div>
          <ul className="grid gap-x-10 gap-y-4 text-sm leading-relaxed text-mocha sm:grid-cols-2">
            <li><b className="text-charcoal">Espacio:</b> deja alrededor del símbolo al menos el grosor de un anillo × 2.</li>
            <li><b className="text-charcoal">Tamaño mínimo:</b> 16 px el símbolo, 72 px de ancho el logotipo.</li>
            <li><b className="text-charcoal">Fondos:</b> versión oscura sobre Ivory/Paper/Sand; versión clara sobre Charcoal.</li>
            <li><b className="text-charcoal">Acento:</b> solo la intersección va en Mocha (Taupe sobre fondo oscuro).</li>
            <li><b className="text-charcoal">No</b> uses degradados, sombras ni colores fuera de la paleta.</li>
            <li><b className="text-charcoal">No</b> separes, rotes ni cambies la proporción de los anillos.</li>
          </ul>
        </section>

        <section className="py-16">
          <p className="eyebrow">Archivos</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-charcoal">Descargas</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FILES.map((f) => (
              <li key={f.href}>
                <a href={f.href} download className="group block overflow-hidden rounded-2xl border border-sand bg-paper transition hover:border-taupe">
                  <div className={`flex h-40 items-center justify-center ${f.bg}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVGs */}
                    <img src={f.href} alt="" className="h-24 w-24" />
                  </div>
                  <div className="flex items-center justify-between p-4 text-sm text-charcoal">
                    {f.label}
                    <ArrowDownToLine className="size-4 text-taupe group-hover:text-charcoal" />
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
