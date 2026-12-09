"use client";

import Link from "next/link";
import { MoodMark } from "@/components/brand/mood-mark";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen, Clapperboard, Compass, Disc3, GitCompareArrows, Home, LogIn, LogOut, Menu, Orbit, Settings, Smile, Tv, UserRound, Fingerprint,
} from "lucide-react";
import { Logo } from "@/components/layout/primitives";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useLibrary } from "@/components/providers/library-provider";
import { cn } from "@/lib/utils";

const NAV = [
  { group: "Tú", items: [
    { href: "/dashboard", label: "Inicio", icon: Home },
    { href: "/discover", label: "Descubrir", icon: Compass },
    { href: "/mood", label: "Mood Explorer", icon: Smile },
  ] },
  { group: "Catálogos", items: [
    { href: "/music", label: "Música", icon: Disc3 },
    { href: "/movies", label: "Películas", icon: Clapperboard },
    { href: "/series", label: "Series", icon: Tv },
    { href: "/books", label: "Libros", icon: BookOpen },
  ] },
  { group: "Herramientas", items: [
    { href: "/discover/cross", label: "Cross Discovery", icon: Orbit },
    { href: "/discover/match", label: "Mood Match", icon: GitCompareArrows },
  ] },
  { group: "Personal", items: [
    { href: "/universe", label: "My Universe", icon: UserRound },
    { href: "/profile", label: "Taste Profile", icon: Fingerprint },
    { href: "/settings", label: "Ajustes", icon: Settings },
  ] },
];

function isActive(pathname: string, href: string) {
  if (href === "/discover") return pathname === "/discover";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, configured } = useLibrary();
  const name = (user?.user_metadata?.display_name as string | undefined) ?? user?.email?.split("@")[0];
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-8 pt-7">
        <Logo href={user ? "/dashboard" : "/"} />
        <p className="mt-1 text-[11px] text-taupe">Find what feels like you.</p>
      </div>
      <nav className="flex-1 space-y-7 overflow-y-auto px-3" aria-label="Principal">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="eyebrow mb-2 px-3 !text-[10px]">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors",
                        active ? "bg-charcoal font-medium text-ivory" : "text-mocha hover:bg-sand/50 hover:text-charcoal",
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.6} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-sand p-4">
        {user ? (
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-sand font-heading text-sm font-bold uppercase text-charcoal">{name?.[0] ?? "M"}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-charcoal">{name}</p>
              <p className="truncate text-xs text-taupe">{user.email}</p>
            </div>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión">
                <LogOut />
              </Button>
            </form>
          </div>
        ) : configured ? (
          <div className="space-y-2">
            <p className="text-xs text-mocha">Guarda favoritos, colecciones y valoraciones.</p>
            <div className="flex gap-2">
              <Button nativeButton={false} render={<Link href="/login" onClick={onNavigate} />} className="flex-1 rounded-full">
                <LogIn /> Entrar
              </Button>
              <Button nativeButton={false} render={<Link href="/register" onClick={onNavigate} />} variant="outline" className="flex-1 rounded-full">
                Crear cuenta
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-taupe">Cuentas desactivadas: Supabase no está configurado.</p>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-sand bg-ivory lg:block">
        <NavContent />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sand bg-ivory/85 px-5 backdrop-blur lg:hidden">
          <Logo />
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Abrir menú">
            <Menu />
          </Button>
        </header>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-[280px] bg-ivory p-0">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <NavContent onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <main className="mx-auto w-full max-w-[1240px] px-5 pb-24 pt-8 md:px-10 md:pt-12">{children}</main>
        <AppFooter />
      </div>
    </div>
  );
}

export function AppFooter() {
  return (
    <footer className="border-t border-sand px-5 py-8 text-xs text-taupe md:px-10">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="flex items-center gap-2"><MoodMark className="h-3.5 w-auto" /> MOOD — Find what feels like you. <Link href="/brand" className="underline underline-offset-2 hover:text-charcoal">Marca</Link></p>
        <p className="max-w-2xl leading-relaxed">
          Música de <a className="underline underline-offset-2 hover:text-charcoal" href="https://www.deezer.com/" target="_blank" rel="noreferrer">Deezer</a> (vistas previas oficiales de 30 s) con enlaces a YouTube. Películas y series de{" "}
          <a className="underline underline-offset-2 hover:text-charcoal" href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a> cuando está configurado (este producto usa la API de TMDB pero no está avalado ni certificado por TMDB);
          si no, películas de <a className="underline underline-offset-2 hover:text-charcoal" href="https://www.wikidata.org/" target="_blank" rel="noreferrer">Wikidata</a> y <a className="underline underline-offset-2 hover:text-charcoal" href="https://www.wikipedia.org/" target="_blank" rel="noreferrer">Wikipedia</a> (CC BY-SA) y series de{" "}
          <a className="underline underline-offset-2 hover:text-charcoal" href="https://www.tvmaze.com/" target="_blank" rel="noreferrer">TVmaze</a> (CC BY-SA). Libros de Google Books y <a className="underline underline-offset-2 hover:text-charcoal" href="https://openlibrary.org/" target="_blank" rel="noreferrer">Open Library</a>.
        </p>
      </div>
    </footer>
  );
}
