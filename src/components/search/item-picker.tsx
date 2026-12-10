"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { Cover } from "@/components/layout/primitives";
import { api } from "@/hooks/use-api";
import { cn } from "@/lib/utils";
import type { Category, ContentItem, Page } from "@/types/content";
import { useT } from "@/i18n/client";

const CATS: Category[] = ["movies", "series", "music", "books"];

/** Search-as-you-type picker over any of the four catalogs. */
export function ItemPicker({ value, onChange, label, placeholder }: { value: ContentItem | null; onChange: (item: ContentItem | null) => void; label: string; placeholder?: string }) {
  const t = useT();
  const [category, setCategory] = useState<Category>("movies");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    timer.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const field = category === "music" ? "track" : category === "books" ? "all" : "title";
        const res = await api<Page<ContentItem>>(`/api/search?category=${category}&field=${field}&q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        setResults(res.items.slice(0, 8));
        setOpen(true);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }, 320);
    return () => {
      clearTimeout(timer.current);
      ctrl.abort();
    };
  }, [q, category]);

  const visible = q.trim().length < 2 ? [] : results;

  if (value) {
    return (
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-3">
        <Cover src={value.image} alt={value.title} category={value.category} className={cn("w-14 shrink-0", value.category === "music" ? "aspect-square" : "aspect-[2/3]")} rounded="rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="eyebrow !text-[10px]">{label} · {t(`common.categories.${value.category}`)}</p>
          <p className="line-clamp-1 font-heading font-bold text-fg">{value.title}</p>
          <p className="line-clamp-1 text-xs text-soft">{[value.subtitle, value.year].filter(Boolean).join(" · ")}</p>
        </div>
        <button type="button" onClick={() => onChange(null)} className="rounded-full p-2 text-subtle hover:bg-line/50 hover:text-fg" aria-label={`Cambiar ${label}`}>
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <p className="eyebrow mb-2">{label}</p>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {CATS.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c} className={cn("rounded-full px-3 py-1 text-xs transition-colors", category === c ? "bg-fg text-canvas" : "bg-line/50 text-soft hover:text-fg")}>
            {t(`common.categories.${c}`)}
          </button>
        ))}
      </div>
      <div className="flex h-12 items-center gap-3 rounded-full border border-line bg-panel px-4 focus-within:border-subtle">
        {loading ? <Loader2 className="size-4 animate-spin text-subtle" /> : <Search className="size-4 text-subtle" />}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => visible.length > 0 && setOpen(true)}
          placeholder={placeholder ?? t("picker.searchIn", { cat: t(`common.categories.${category}`) })}
          aria-label={label}
          maxLength={200}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle"
        />
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      {open && visible.length > 0 && (
        <ul className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl border border-line bg-panel p-1.5 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]" role="listbox">
          {visible.map((r) => (
            <li key={r.ref}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  onChange(r);
                  setOpen(false);
                  setQ("");
                }}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-line/40"
              >
                <Cover src={r.image} alt={r.title} category={r.category} className={cn("w-10 shrink-0", r.category === "music" ? "aspect-square" : "aspect-[2/3]")} rounded="rounded-md" />
                <span className="min-w-0">
                  <span className="line-clamp-1 text-sm font-medium text-fg">{r.title}</span>
                  <span className="line-clamp-1 text-xs text-subtle">{[r.subtitle, r.year].filter(Boolean).join(" · ")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && !loading && q.trim().length >= 2 && results.length === 0 && !error && <p className="mt-2 text-xs text-subtle">{t("finder.noResults")}</p>}
    </div>
  );
}
