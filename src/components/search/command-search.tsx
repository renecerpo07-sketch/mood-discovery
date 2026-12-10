"use client";

/* eslint-disable @next/next/no-img-element -- remote covers */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock, CornerDownLeft, Images, Loader2, Search, Smile, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useQuickView } from "@/components/cards/quick-view";
import { useLibrary } from "@/components/providers/library-provider";
import { api } from "@/hooks/use-api";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { clearSearches, listSearches, logSearch } from "@/lib/database/repo";
import { useI18n } from "@/i18n/client";
import { useLabels } from "@/i18n/labels";
import { MOODS } from "@/lib/recommendations/moods";
import { INSPIRATION_COLLECTIONS } from "@/lib/inspiration";
import { cn } from "@/lib/utils";
import type { Category, ContentItem } from "@/types/content";

type Tab = "all" | Category;
const TABS: Tab[] = ["all", "music", "movies", "series", "books"];
// Genre / style names are searched as typed in the catalogs, so they stay as proper genre names.
const GENRE_IDEAS = ["dream pop", "neo-noir", "bossa nova", "shoegaze", "jazz", "film noir", "true crime", "science fiction", "magical realism", "poetry"];
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const LOCAL_KEY = "mood:recent-searches";

interface Group { title: string; items: ContentItem[] }

const Ctx = createContext<{ open: (q?: string) => void } | null>(null);
export const useCommandSearch = () => useContext(Ctx);

function readLocal(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]").slice(0, 8);
  } catch {
    return [];
  }
}

/** Global search palette (⌘K / Ctrl+K / "/"): live suggestions, tabs, recent searches. */
export function CommandSearchProvider({ children }: { children: ReactNode }) {
  const { t: tr } = useI18n();
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState("");
  const show = useCallback((q?: string) => {
    setInitial(q ?? "");
    setOpen(true);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);
  const value = useMemo(() => ({ open: show }), [show]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="top-[12vh] max-h-[76vh] w-[min(720px,calc(100vw-1.5rem))] max-w-none translate-y-0 gap-0 overflow-hidden rounded-3xl border-line bg-surface/95 p-0 backdrop-blur-xl sm:max-w-none">
          <DialogTitle className="sr-only">{tr("search.dialogTitle")}</DialogTitle>
          {open && <Palette initial={initial} onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
}

function Palette({ initial, onClose }: { initial: string; onClose: () => void }) {
  const router = useRouter();
  const qv = useQuickView();
  const { user } = useLibrary();
  const sb = getBrowserSupabase();
  const [q, setQ] = useState(initial);
  const [tab, setTab] = useState<Tab>("all");
  // Results are stored with the query they answer, so "loading" is simply "the shown results are for another query".
  const [result, setResult] = useState<{ key: string; groups: Group[] }>({ key: "", groups: [] });
  const [recent, setRecent] = useState<string[]>(readLocal);
  const [active, setActive] = useState(0);
  const req = useRef(0);
  const { t } = useI18n();
  const labels = useLabels();

  useEffect(() => {
    if (sb && user) listSearches(sb, 8).then((rows) => setRecent((r) => [...new Set([...rows.map((x) => x.query), ...r])].slice(0, 8))).catch(() => {});
  }, [sb, user]);

  // Debounced live search.
  const term = q.trim();
  const key = `${tab}|${term}`;
  const searching = term.length >= 2;
  const loading = searching && result.key !== key;
  const groups = searching && result.key === key ? result.groups : [];
  // Instant local matches: moods and visual inspiration collections (localized names).
  const quick = useMemo(() => {
    if (term.length < 2) return { moods: [], collections: [] };
    const f = fold(term);
    return {
      moods: MOODS.filter((m) => fold(labels.mood(m.id).name).includes(f) || m.id.includes(f)).slice(0, 4),
      collections: INSPIRATION_COLLECTIONS.filter((c) => fold(t(`inspiration.collections.${c.id}.name`)).includes(f) || c.query.includes(f)).slice(0, 3),
    };
  }, [term, labels, t]);
  const hasQuick = quick.moods.length + quick.collections.length > 0;

  useEffect(() => {
    if (term.length < 2) return;
    const id = ++req.current;
    const timer = window.setTimeout(async () => {
      try {
        let next: Group[];
        const enc = encodeURIComponent(term);
        if (tab === "all") {
          const r = await api<Record<Category, ContentItem[]>>(`/api/search?q=${enc}&category=all`);
          next = [
            { title: "search.groups.tracks", items: r.music.slice(0, 4) },
            { title: "common.categories.movies", items: r.movies.slice(0, 4) },
            { title: "common.categories.series", items: r.series.slice(0, 4) },
            { title: "common.categories.books", items: r.books.slice(0, 4) },
          ];
        } else if (tab === "music") {
          const [ar, tr, al] = await Promise.all(
            (["artist", "track", "album"] as const).map((f) => api<{ items: ContentItem[] }>(`/api/search?q=${enc}&category=music&field=${f}`).catch(() => ({ items: [] }))),
          );
          next = [
            { title: "search.groups.artists", items: ar.items.slice(0, 4) },
            { title: "search.groups.tracks", items: tr.items.slice(0, 5) },
            { title: "search.groups.albums", items: al.items.slice(0, 4) },
          ];
        } else {
          const r = await api<{ items: ContentItem[] }>(`/api/search?q=${enc}&category=${tab}`);
          next = [{ title: `common.categories.${tab}`, items: r.items.slice(0, 10) }];
        }
        if (id === req.current) {
          setResult({ key, groups: next.filter((g) => g.items.length) });
          setActive(0);
        }
      } catch {
        if (id === req.current) setResult({ key, groups: [] });
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [term, tab, key]);

  const flat = groups.flatMap((g) => g.items);

  const remember = (term: string) => {
    const list = [term, ...readLocal().filter((x) => x !== term)].slice(0, 8);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
    if (sb && user) logSearch(sb, term, tab).catch(() => {});
  };
  const goAll = (term = q.trim()) => {
    if (!term) return;
    remember(term);
    onClose();
    router.push(`/discover?q=${encodeURIComponent(term)}`);
  };
  const openItem = (item: ContentItem) => {
    if (q.trim()) remember(q.trim());
    onClose();
    qv?.open(item);
  };
  const clearRecent = () => {
    localStorage.removeItem(LOCAL_KEY);
    setRecent([]);
    if (sb && user) clearSearches(sb).catch(() => {});
  };

  const offsets = groups.map((_, gi) => groups.slice(0, gi).reduce((acc, g) => acc + g.items.length, 0));
  return (
    <div
      className="flex max-h-[76vh] flex-col"
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActive((a) => Math.min(a + 1, flat.length - 1));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActive((a) => Math.max(a - 1, 0));
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (flat[active] && !e.shiftKey) openItem(flat[active]);
          else goAll();
        }
      }}
    >
      <div className="flex items-center gap-3 border-b border-line px-5">
        {loading ? <Loader2 className="size-5 shrink-0 animate-spin text-violet" /> : <Search className="size-5 shrink-0 text-subtle" />}
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={200}
          aria-label={t("search.aria")}
          placeholder={t("search.placeholder")}
          className="h-16 min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-subtle md:text-lg"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label={t("search.clear")} className="flex size-8 items-center justify-center rounded-full text-subtle hover:bg-panel hover:text-fg">
            <X className="size-4" />
          </button>
        )}
        <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[10px] text-subtle sm:block">ESC</kbd>
      </div>

      <div role="tablist" aria-label={t("radarx.f.category")} className="scrollbar-none flex gap-1 overflow-x-auto border-b border-line px-3 py-2">
        {TABS.map((id) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn("relative shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors", tab === id ? "text-canvas" : "text-soft hover:text-fg")}
          >
            {tab === id && <motion.span layoutId="search-tab" className="absolute inset-0 rounded-full bg-lavender" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{id === "all" ? t("search.all") : labels.category(id)}</span>
          </button>
        ))}
      </div>

      <div className="min-h-[220px] flex-1 overflow-y-auto p-3">
        {!searching ? (
          <div className="space-y-6 p-2">
            {recent.length > 0 && (
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <p className="eyebrow">{t("search.recent")}</p>
                  <button type="button" onClick={clearRecent} className="text-xs text-subtle hover:text-fg">{t("search.clearRecent")}</button>
                </div>
                <ul className="space-y-0.5">
                  {recent.map((r) => (
                    <li key={r}>
                      <button type="button" onClick={() => setQ(r)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-soft hover:bg-panel hover:text-fg">
                        <Clock className="size-4 text-subtle" /> {r}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <p className="eyebrow mb-3">{t("search.byMood")}</p>
              <div className="flex flex-wrap gap-2">
                {MOODS.slice(0, 14).map((m) => (
                  <button key={m.id} type="button" onClick={() => { onClose(); router.push(`/mood?m=${m.id}`); }} className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-1.5 text-sm text-soft transition hover:border-violet/60 hover:text-fg">
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: m.colors[0] }} /> {labels.mood(m.id).name}
                  </button>
                ))}
              </div>
            </section>
            <section>
              <p className="eyebrow mb-3">{t("search.tryGenre")}</p>
              <div className="flex flex-wrap gap-2">
                {GENRE_IDEAS.map((g) => (
                  <button key={g} type="button" onClick={() => setQ(g)} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-sm text-soft transition hover:border-violet/60 hover:text-fg">
                    {g}
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : !loading && groups.length === 0 && !hasQuick ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <Search className="size-7 text-subtle" strokeWidth={1.4} />
            <p className="font-heading font-bold text-fg">{t("common.state.noResults", { q: q.trim() })}</p>
            <p className="text-sm text-soft">{t("search.noResultsText")}</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {hasQuick && (
              <motion.section key="quick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-3 flex flex-wrap gap-2 px-3 pt-2">
                {quick.moods.map((m) => (
                  <button key={m.id} type="button" onClick={() => { onClose(); router.push(`/mood?m=${m.id}`); }} className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-1.5 text-sm text-fg hover:border-violet/60">
                    <Smile className="size-4 text-subtle" /> {t("search.moodResult", { name: labels.mood(m.id).name })}
                  </button>
                ))}
                {quick.collections.map((c) => (
                  <button key={c.id} type="button" onClick={() => { onClose(); router.push(`/inspiration?c=${c.id}`); }} className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-1.5 text-sm text-fg hover:border-violet/60">
                    <Images className="size-4 text-subtle" /> {t(`inspiration.collections.${c.id}.name`)}
                  </button>
                ))}
                <button type="button" onClick={() => { onClose(); router.push(`/inspiration?q=${encodeURIComponent(term)}`); }} className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-1.5 text-sm text-soft hover:border-violet/60 hover:text-fg">
                  <Images className="size-4 text-subtle" /> {t("search.inspirationFor", { q: term })}
                </button>
              </motion.section>
            )}
            {groups.map((g, gi) => (
              <motion.section key={tab + g.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-3">
                <p className="eyebrow px-3 pb-1.5 pt-2">{t(g.title)}</p>
                <ul>
                  {g.items.map((item, ii) => {
                    const idx = offsets[gi] + ii;
                    return (
                      <li key={item.ref}>
                        <button
                          type="button"
                          onMouseEnter={() => setActive(idx)}
                          onClick={() => openItem(item)}
                          className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors", active === idx ? "bg-panel" : "hover:bg-panel/60")}
                        >
                          <span className={cn("block size-11 shrink-0 overflow-hidden bg-line", item.kind === "artist" ? "rounded-full" : "rounded-lg", item.category !== "music" && "h-14 w-10")}>
                            {item.image && <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-1 text-sm font-medium text-fg">{item.title}</span>
                            <span className="line-clamp-1 text-xs text-soft">
                              {labels.kind(item.kind)}
                              {item.subtitle ? ` · ${item.subtitle}` : ""}
                              {item.year ? ` · ${item.year}` : ""}
                            </span>
                          </span>
                          {active === idx && <CornerDownLeft className="size-4 text-subtle" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </motion.section>
            ))}
          </AnimatePresence>
        )}
      </div>

      {q.trim() && (
        <button type="button" onClick={() => goAll()} className="flex items-center justify-between border-t border-line px-5 py-3.5 text-sm text-soft transition hover:bg-panel hover:text-fg">
          <span>
            {t("search.seeAll", { q: q.trim() })}
          </span>
          <ArrowRight className="size-4" />
        </button>
      )}
    </div>
  );
}
