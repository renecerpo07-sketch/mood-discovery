"use client";

/* eslint-disable @next/next/no-img-element -- catalog covers */
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, CalendarHeart, GitCompareArrows, Library, Orbit, Radar, Sparkles, type LucideIcon } from "lucide-react";
import { Spotlight } from "@/components/motion/interactive";
import { Stagger, StaggerItem } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import type { ContentItem } from "@/types/content";

interface Tile { href: string; title: string; text: string; icon: LucideIcon; className: string; art?: "covers" | "radar" | "orbit" }

const TILES: Tile[] = [
  { href: "/discover/match", title: "Mood Match", text: "Elige cómo te sientes, la energía y la experiencia que buscas. MOOD hace el resto.", icon: GitCompareArrows, className: "md:col-span-2 md:row-span-2", art: "covers" },
  { href: "/radar", title: "Discovery Radar", text: "Tendencias, joyas ocultas, novedades y selecciones editoriales.", icon: Radar, className: "", art: "radar" },
  { href: "/daily", title: "Daily Mood", text: "Una canción, una película, una serie y un libro. Cada día.", icon: CalendarHeart, className: "" },
  { href: "/discover/cross", title: "Cross Discovery", text: "De una película a un disco, de un disco a un libro.", icon: Orbit, className: "", art: "orbit" },
  { href: "/surprise", title: "Surprise Me", text: "Una ruleta que respeta tus gustos.", icon: Sparkles, className: "" },
  { href: "/universe", title: "Mi colección", text: "Favoritos, colecciones, por ver, por leer y completados.", icon: Library, className: "md:col-span-2" },
];

export function Bento({ covers }: { covers: ContentItem[] }) {
  return (
    <Stagger className="grid auto-rows-[220px] gap-4 md:grid-cols-4" stagger={0.07}>
      {TILES.map((t) => (
        <StaggerItem key={t.href} kind="scale" className={t.className}>
          <Spotlight className="gradient-border h-full rounded-3xl bg-panel/70">
            <Link href={t.href} data-cursor="card" data-cursor-label="EXPLORE" className="group relative flex h-full flex-col justify-between p-6">
              {t.art === "covers" && (
                <div aria-hidden className="pointer-events-none absolute -right-6 top-6 flex gap-3 opacity-70 transition duration-700 group-hover:-translate-x-4 group-hover:opacity-100">
                  {covers.slice(0, 3).map((c, i) => (
                    <img key={c.ref} src={c.image ?? undefined} alt="" referrerPolicy="no-referrer" className={cn("w-28 rounded-2xl object-cover shadow-2xl", c.category === "music" ? "aspect-square" : "aspect-[2/3]", i === 1 && "translate-y-10")} />
                  ))}
                </div>
              )}
              {t.art === "radar" && (
                <div aria-hidden className="pointer-events-none absolute right-5 top-5 size-24 rounded-full border border-line">
                  <span className="absolute inset-3 rounded-full border border-line" />
                  <span className="absolute inset-7 rounded-full border border-line" />
                  <motion.span className="absolute left-1/2 top-1/2 h-1/2 w-px origin-top bg-gradient-to-b from-pink to-transparent" animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }} />
                </div>
              )}
              {t.art === "orbit" && (
                <motion.div aria-hidden className="pointer-events-none absolute right-6 top-6 size-20 rounded-full border border-dashed border-violet/50" animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }}>
                  <span className="absolute -top-1 left-1/2 size-2 rounded-full bg-pink" />
                </motion.div>
              )}
              <t.icon className="size-6 text-lavender transition-transform duration-500 group-hover:scale-110" strokeWidth={1.5} />
              <div className="relative">
                <p className="flex items-center gap-2 font-heading text-xl font-bold text-fg">
                  {t.title} <ArrowUpRight className="size-4 text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
                </p>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-soft">{t.text}</p>
              </div>
            </Link>
          </Spotlight>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
