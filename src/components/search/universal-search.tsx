"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Universal search bar: sends the query to /discover, which searches the four catalogs at once. */
import { useT } from "@/i18n/client";

export function UniversalSearch({ size = "md", autoFocus, defaultValue = "", className, placeholder }: { size?: "md" | "lg"; autoFocus?: boolean; defaultValue?: string; className?: string; placeholder?: string }) {
  const router = useRouter();
  const t = useT();
  const [q, setQ] = useState(defaultValue);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        if (v) router.push(`/discover?q=${encodeURIComponent(v)}`);
      }}
      className={cn(
        "group flex items-center gap-3 rounded-full border border-line bg-panel pl-5 pr-1.5 shadow-[0_1px_0_rgba(0,0,0,0.03)] transition-all focus-within:border-subtle focus-within:shadow-[0_10px_30px_-18px_rgba(0,0,0,0.5)]",
        size === "lg" ? "h-16" : "h-12",
        className,
      )}
    >
      <Search className={cn("shrink-0 text-subtle", size === "lg" ? "size-5" : "size-4")} />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        maxLength={200}
        aria-label={t("picker.searchMood")}
        placeholder={placeholder ?? t("picker.universal")}
        className={cn("min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-subtle", size === "lg" ? "text-base md:text-lg" : "text-sm")}
      />
      <button
        type="submit"
        aria-label={t("common.search.label")}
        className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-fg text-canvas transition-transform hover:scale-[1.03] active:scale-95", size === "lg" ? "size-12" : "size-9")}
      >
        <ArrowRight className="size-4" />
      </button>
    </form>
  );
}
