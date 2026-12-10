"use client";

/* eslint-disable @next/next/no-img-element -- user avatars come from Supabase Storage or Google */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen, BookMarked, CalendarHeart, ChevronsLeft, Clapperboard, Compass, Dices, Disc3, Fingerprint, Film, GitCompareArrows, Home, Images, Library, ListMusic, LogIn, LogOut, Menu,
  Orbit, Radar, Search, Settings, Smile, Sparkles, Tv, UserRound, type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/layout/primitives";
import { MoodMark } from "@/components/brand/mood-mark";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLibrary } from "@/components/providers/library-provider";
import { useCommandSearch } from "@/components/search/command-search";
import { ScrollProgress } from "@/components/motion/scroll";
import { GlowButton } from "@/components/motion/glow-button";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { LanguageMenu, ThemeMenu } from "@/components/providers/preferences";

/** label = key in the "nav" dictionary namespace. */
type NavItem = { href: string; label: string; icon: LucideIcon };
const NAV: { group: string; items: NavItem[] }[] = [
  { group: "groups.you", items: [
    { href: "/dashboard", label: "home", icon: Home },
    { href: "/discover", label: "discover", icon: Compass },
    { href: "/mood", label: "mood", icon: Smile },
    { href: "/radar", label: "radar", icon: Radar },
    { href: "/inspiration", label: "inspiration", icon: Images },
    { href: "/daily", label: "daily", icon: CalendarHeart },
  ] },
  { group: "groups.catalogs", items: [
    { href: "/music", label: "music", icon: Disc3 },
    { href: "/movies", label: "movies", icon: Clapperboard },
    { href: "/series", label: "series", icon: Tv },
    { href: "/books", label: "books", icon: BookOpen },
  ] },
  { group: "groups.explore", items: [
    { href: "/playlists", label: "playlists", icon: ListMusic },
    { href: "/cinema", label: "cinema", icon: Film },
    { href: "/bookshelf", label: "bookshelf", icon: BookMarked },
    { href: "/surprise", label: "surprise", icon: Dices },
    { href: "/discover/match", label: "match", icon: GitCompareArrows },
    { href: "/discover/cross", label: "cross", icon: Orbit },
  ] },
  { group: "groups.personal", items: [
    { href: "/universe", label: "collection", icon: Library },
    { href: "/profile", label: "profile", icon: Fingerprint },
    { href: "/settings", label: "settings", icon: Settings },
  ] },
];

const MOBILE_TABS: NavItem[] = [
  { href: "/dashboard", label: "home", icon: Home },
  { href: "/mood", label: "short.moods", icon: Smile },
  { href: "/inspiration", label: "inspiration", icon: Images },
  { href: "/universe", label: "short.collection", icon: Library },
];

function isActive(pathname: string, href: string) {
  if (href === "/discover") return pathname === "/discover";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function useAccount() {
  const { user } = useLibrary();
  const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const name = meta.display_name ?? meta.full_name ?? meta.name ?? user?.email?.split("@")[0] ?? null;
  const avatar = meta.avatar_url ?? meta.picture ?? null;
  return { user, name, avatar };
}

export function Avatar({ name, src, className }: { name?: string | null; src?: string | null; className?: string }) {
  return (
    <span className={cn("relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mood-gradient font-heading text-sm font-bold uppercase text-on-tone", className)}>
      {src ? <img src={src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" /> : (name?.[0] ?? "M")}
    </span>
  );
}

function NavLink({ item, collapsed, onNavigate, layoutGroup }: { item: NavItem; collapsed: boolean; onNavigate?: () => void; layoutGroup: string }) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  const t = useT();
  const label = t(`nav.${item.label}`);
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      className={cn(
        "group/nav relative flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-violet",
        collapsed && "justify-center px-0",
        active ? "text-fg" : "text-soft hover:text-fg",
      )}
    >
      {active && (
        <motion.span
          layoutId={`nav-active-${layoutGroup}`}
          className="absolute inset-0 rounded-xl border border-violet/30 bg-[linear-gradient(110deg,color-mix(in_srgb,var(--tone)_22%,transparent),color-mix(in_srgb,var(--tone-2)_8%,transparent))]"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        />
      )}
      <Icon className={cn("relative size-[18px] shrink-0 transition-transform duration-300 group-hover/nav:scale-110", active && "text-lavender")} strokeWidth={1.7} />
      {!collapsed && <span className="relative truncate">{label}</span>}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function NavContent({ collapsed = false, onNavigate, onToggle, layoutGroup }: { collapsed?: boolean; onNavigate?: () => void; onToggle?: () => void; layoutGroup: string }) {
  const { user, configured } = useLibrary();
  const t = useT();
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center justify-between px-6 pb-6 pt-7", collapsed && "flex-col gap-4 px-0")}>
        {collapsed ? (
          <Link href={user ? "/dashboard" : "/"} aria-label={t("common.a11y.home")}>
            <MoodMark className="h-6 w-auto" />
          </Link>
        ) : (
          <div>
            <Logo href={user ? "/dashboard" : "/"} />
            <p className="mt-1 text-[11px] text-subtle">{t("nav.tagline")}</p>
          </div>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? t("common.a11y.expand") : t("common.a11y.collapse")}
            className="flex size-8 items-center justify-center rounded-lg text-subtle transition hover:bg-panel hover:text-fg"
          >
            <ChevronsLeft className={cn("size-4 transition-transform duration-500", collapsed && "rotate-180")} />
          </button>
        )}
      </div>
      <nav className={cn("scrollbar-none flex-1 space-y-6 overflow-y-auto px-4", collapsed && "px-3")} aria-label={t("common.a11y.mainNav")}>
        {NAV.map((g) => (
          <div key={g.group}>
            {!collapsed ? <p className="eyebrow mb-2 px-3 !text-[10px]">{t(`nav.${g.group}`)}</p> : <div className="mx-auto mb-2 h-px w-6 bg-line" />}
            <ul className="space-y-0.5">
              {g.items.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} collapsed={collapsed} onNavigate={onNavigate} layoutGroup={layoutGroup} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {!user && !collapsed && (
        <div className="m-4 rounded-2xl border border-line bg-panel/60 p-4">
          {configured ? (
            <>
              <p className="text-xs leading-relaxed text-soft">{t("nav.guest.pitch")}</p>
              <div className="mt-3 flex gap-2">
                <Link href="/login" onClick={onNavigate} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-fg text-sm font-semibold text-canvas transition hover:bg-lavender">
                  <LogIn className="size-4" /> {t("common.actions.signIn")}
                </Link>
                <Link href="/register" onClick={onNavigate} className="flex h-9 flex-1 items-center justify-center rounded-full border border-line text-sm text-fg transition hover:border-violet">
                  {t("common.actions.signUp")}
                </Link>
              </div>
            </>
          ) : (
            <p className="text-xs text-subtle">{t("nav.guest.disabled")}</p>
          )}
        </div>
      )}
      {onNavigate && (
        <div className="flex items-center gap-2 border-t border-line px-4 py-4">
          <LanguageMenu className="flex-1 justify-center" />
          <ThemeMenu />
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const { user, name, avatar } = useAccount();
  const { configured } = useLibrary();
  const t = useT();
  if (!user) {
    return configured ? (
      <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm text-fg transition hover:border-violet">
        <LogIn className="size-4" /> <span className="hidden sm:inline">{t("common.actions.signIn")}</span>
      </Link>
    ) : null;
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full p-0.5 outline-none ring-violet transition focus-visible:ring-2" aria-label={t("common.a11y.account")}>
        <Avatar name={name} src={avatar} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 border-line bg-surface">
        <DropdownMenuLabel className="px-2 py-2">
          <span className="block truncate text-sm font-semibold text-fg">{name}</span>
          <span className="block truncate text-xs font-normal text-soft">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/profile" />}>
          <UserRound /> {t("nav.profile")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/universe" />}>
          <Library /> {t("nav.collection")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>
          <Settings /> {t("nav.settings")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive"
          onClick={() => {
            // POST to the sign-out route (clears the server session cookie), then go home.
            const f = document.createElement("form");
            f.method = "post";
            f.action = "/auth/signout";
            document.body.appendChild(f);
            f.submit();
          }}
        >
          <LogOut /> {t("common.actions.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const search = useCommandSearch();
  const t = useT();
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-canvas/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-3 px-5 md:px-10">
        <button type="button" onClick={onMenu} aria-label={t("common.a11y.openMenu")} className="flex size-10 items-center justify-center rounded-xl text-soft hover:bg-panel hover:text-fg lg:hidden">
          <Menu className="size-5" />
        </button>
        <Link href="/dashboard" className="lg:hidden" aria-label={t("common.a11y.home")}>
          <MoodMark className="h-5 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => search?.open()}
          className="group flex h-10 min-w-0 flex-1 items-center gap-3 rounded-full border border-line bg-panel/60 px-4 text-left text-sm text-subtle transition hover:border-violet/50 hover:text-soft md:max-w-md"
        >
          <Search className="size-4 shrink-0 transition-transform group-hover:scale-110" />
          <span className="truncate">{t("common.search.placeholder")}</span>
          <kbd className="ml-auto hidden rounded-md border border-line px-1.5 py-0.5 text-[10px] sm:block">Ctrl K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-2">
          <GlowButton href="/surprise" size="md" className="hidden h-10 px-4 sm:inline-flex" magnetic={false}>
            <Sparkles className="size-4" /> {t("common.actions.surprise")}
          </GlowButton>
          <LanguageMenu compact className="hidden md:inline-flex xl:hidden" />
          <LanguageMenu className="hidden xl:inline-flex" />
          <ThemeMenu className="hidden sm:grid" />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

function MobileTabs() {
  const pathname = usePathname();
  const search = useCommandSearch();
  const t = useT();
  return (
    <nav aria-label={t("common.a11y.mobileNav")} className="glass fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl px-2 py-1.5 lg:hidden">
      {MOBILE_TABS.slice(0, 2).map((t) => (
        <MobileTab key={t.href} item={t} active={isActive(pathname, t.href)} />
      ))}
      <button type="button" onClick={() => search?.open()} aria-label={t("common.search.label")} className="flex size-12 items-center justify-center rounded-full bg-mood-gradient text-on-tone shadow-[0_8px_30px_-8px_var(--tone)]">
        <Search className="size-5" />
      </button>
      {MOBILE_TABS.slice(2).map((t) => (
        <MobileTab key={t.href} item={t} active={isActive(pathname, t.href)} />
      ))}
    </nav>
  );
}

function MobileTab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  const t = useT();
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("relative flex w-16 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px]", active ? "text-fg" : "text-subtle")}>
      {active && <motion.span layoutId="mobile-tab" className="absolute inset-0 rounded-xl bg-veil-5" />}
      <Icon className={cn("relative size-5", active && "text-lavender")} strokeWidth={1.7} />
      <span className="relative">{t(`nav.${item.label}`)}</span>
    </Link>
  );
}

const COLLAPSE_KEY = "mood:sidebar-collapsed";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    // Restore the user's sidebar preference (browser-only storage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);
  const toggle = () =>
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });

  return (
    <div className="relative min-h-screen bg-canvas">
      <ScrollProgress />
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-[480px] w-[720px] rounded-full bg-violet/[0.07] blur-[120px]" />
        <div className="absolute -right-40 top-1/2 h-[420px] w-[520px] rounded-full bg-pink/[0.05] blur-[120px]" />
      </div>
      <div className={cn("relative lg:grid lg:transition-[grid-template-columns] lg:duration-500", collapsed ? "lg:grid-cols-[84px_1fr]" : "lg:grid-cols-[264px_1fr]")}>
        <aside className="sticky top-0 hidden h-screen border-r border-line/70 bg-surface/60 backdrop-blur-xl lg:block">
          <NavContent collapsed={collapsed} onToggle={toggle} layoutGroup="desktop" />
        </aside>
        <div className="min-w-0">
          <TopBar onMenu={() => setOpen(true)} />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent side="left" className="w-[290px] border-line bg-surface p-0">
              <SheetTitle className="sr-only"><MenuTitle /></SheetTitle>
              <NavContent onNavigate={() => setOpen(false)} layoutGroup="sheet" />
            </SheetContent>
          </Sheet>
          <main className="mx-auto w-full max-w-[1320px] px-5 pb-32 pt-8 md:px-10 md:pt-12 lg:pb-24">{children}</main>
          <AppFooter />
        </div>
      </div>
      <MobileTabs />
    </div>
  );
}

function MenuTitle() {
  return <>{useT()("common.a11y.menu")}</>;
}

export function AppFooter() {
  const t = useT();
  const a = "underline decoration-line underline-offset-2 transition hover:text-fg hover:decoration-violet";
  return (
    <footer className="border-t border-line/70 px-5 py-10 text-xs text-subtle md:px-10">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <p className="flex items-center gap-2 text-soft">
          <MoodMark className="h-3.5 w-auto" /> MOOD — {t("nav.tagline")}{" "}
          <Link href="/brand" className={a}>
            {t("nav.brand")}
          </Link>{" "}
          ·{" "}
          <Link href="/privacy" className={a}>
            {t("legal.privacyLink")}
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className={a}>
            {t("legal.termsLink")}
          </Link>
        </p>
        <p className="max-w-2xl leading-relaxed">
          {t("nav.footer.credits")}{" "}
          <a className={a} href="https://www.deezer.com/" target="_blank" rel="noreferrer">Deezer</a> ·{" "}
          <a className={a} href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a> ·{" "}
          <a className={a} href="https://www.wikidata.org/" target="_blank" rel="noreferrer">Wikidata</a> ·{" "}
          <a className={a} href="https://www.tvmaze.com/" target="_blank" rel="noreferrer">TVmaze</a> ·{" "}
          <a className={a} href="https://openlibrary.org/" target="_blank" rel="noreferrer">Open Library</a> ·{" "}
          <a className={a} href="https://www.pexels.com/" target="_blank" rel="noreferrer">Pexels</a> ·{" "}
          <a className={a} href="https://openverse.org/" target="_blank" rel="noreferrer">Openverse</a>
        </p>
      </div>
    </footer>
  );
}
