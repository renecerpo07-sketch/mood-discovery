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

const PALETTE: { name: string; hex: string; use: string }[] = [
  { name: "Canvas", hex: BRAND.canvas, use: "Fondo principal. La noche de MOOD." },
  { name: "Surface", hex: BRAND.surface, use: "Fondos secundarios, barras y modales." },
  { name: "Panel", hex: BRAND.panel, use: "Tarjetas y superficies elevadas." },
  { name: "Line", hex: BRAND.line, use: "Bordes y separadores." },
  { name: "Violet", hex: BRAND.violet, use: "Color primario y acción principal." },
  { name: "Pink", hex: BRAND.pink, use: "Acento secundario, final de los degradados." },
  { name: "Lavender", hex: BRAND.lavender, use: "Violeta suave para estados activos y etiquetas." },
  { name: "Text", hex: BRAND.fg, use: "Texto principal y trazos del símbolo." },
  { name: "Muted", hex: BRAND.soft, use: "Texto secundario e iconos en reposo." },
];

const FILES = [
  { href: "/brand/mood-mark.svg", label: "Símbolo · sobre oscuro", bg: "bg-canvas" },
  { href: "/brand/mood-mark-inverse.svg", label: "Símbolo · sobre claro", bg: "bg-fg" },
  { href: "/brand/mood-app-icon.svg", label: "Icono de app", bg: "bg-panel" },
  { href: "/brand/mood-app-icon-light.svg", label: "Icono de app · claro", bg: "bg-panel" },
];

export default function BrandPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-6 md:px-10">
        <Link href="/" className="group inline-flex text-[24px]" aria-label="MOOD, inicio">
          <Wordmark />
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-soft hover:text-fg">
          <ArrowLeft className="size-4" /> Volver
        </Link>
      </header>

      <main className="mx-auto max-w-[1240px] px-5 pb-24 md:px-10">
        <section className="grid gap-12 border-b border-line py-16 md:grid-cols-[1.1fr_1fr] md:items-center md:py-24">
          <div>
            <p className="eyebrow">Identidad de marca</p>
            <h1 className="mt-4 text-balance font-heading text-5xl font-extrabold tracking-[-0.045em] text-fg md:text-7xl">Intersección.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">
              Dos círculos del mismo tamaño: lo que sientes y lo que descubres. Donde se cruzan está MOOD. La intersección es la única forma rellena de la marca y
              siempre lleva el degradado violeta → rosa.
            </p>
          </div>
          <div className="flex aspect-square items-center justify-center rounded-[2rem] border border-line bg-panel">
            <MoodMark className="w-1/2" title="Símbolo de MOOD" />
          </div>
        </section>

        <section className="grid gap-10 border-b border-line py-16 md:grid-cols-[280px_1fr]">
          <div>
            <p className="eyebrow">Logotipo</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-fg">M◯◯D</h2>
            <p className="mt-3 text-sm leading-relaxed text-soft">
              Manrope ExtraBold con interletrado −4 %. La doble O es el propio símbolo: el grosor del anillo iguala el trazo de la tipografía.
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
          <p className="eyebrow">Paleta</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-fg">Nocturne</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-9">
            {PALETTE.map((c) => (
              <li key={c.name} className="overflow-hidden rounded-2xl border border-line bg-panel">
                <div className="h-32" style={{ background: c.hex }} />
                <div className="p-4">
                  <p className="font-heading font-bold text-fg">{c.name}</p>
                  <p className="font-mono text-xs text-subtle">{c.hex}</p>
                  <p className="mt-2 text-xs leading-relaxed text-soft">{c.use}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-10 border-b border-line py-16 md:grid-cols-2">
          <div>
            <p className="eyebrow">Titulares</p>
            <p className="mt-4 font-heading text-5xl font-extrabold tracking-[-0.04em] text-fg">Manrope</p>
            <p className="mt-2 text-sm text-soft">ExtraBold 800 para titulares y logotipo; Bold 700 para secciones.</p>
          </div>
          <div>
            <p className="eyebrow">Texto</p>
            <p className="mt-4 font-sans text-5xl text-fg">DM Sans</p>
            <p className="mt-2 text-sm text-soft">Regular 400 y Medium 500 para lectura, interfaz y datos.</p>
          </div>
        </section>

        <section className="grid gap-10 border-b border-line py-16 md:grid-cols-[280px_1fr]">
          <div>
            <p className="eyebrow">Uso</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-fg">Reglas</h2>
          </div>
          <ul className="grid gap-x-10 gap-y-4 text-sm leading-relaxed text-soft sm:grid-cols-2">
            <li><b className="text-fg">Espacio:</b> deja alrededor del símbolo al menos el grosor de un anillo × 2.</li>
            <li><b className="text-fg">Tamaño mínimo:</b> 16 px el símbolo, 72 px de ancho el logotipo.</li>
            <li><b className="text-fg">Fondos:</b> anillos claros sobre Canvas/Surface/Panel; anillos oscuros sobre fondos claros.</li>
            <li><b className="text-fg">Acento:</b> solo la intersección lleva el degradado violeta → rosa.</li>
            <li><b className="text-fg">No</b> uses colores fuera de la paleta ni degradados en los anillos.</li>
            <li><b className="text-fg">No</b> separes, rotes ni cambies la proporción de los anillos.</li>
          </ul>
        </section>

        <section className="py-16">
          <p className="eyebrow">Archivos</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-fg">Descargas</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FILES.map((f) => (
              <li key={f.href}>
                <a href={f.href} download className="group block overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-subtle">
                  <div className={`flex h-40 items-center justify-center ${f.bg}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVGs */}
                    <img src={f.href} alt="" className="h-24 w-24" />
                  </div>
                  <div className="flex items-center justify-between p-4 text-sm text-fg">
                    {f.label}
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
