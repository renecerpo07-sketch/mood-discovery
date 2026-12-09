"use client";

import { motion } from "motion/react";
import { MOODS, type MoodId } from "@/lib/recommendations/moods";
import { cn } from "@/lib/utils";

/** Mood selector: each mood glows with its own two-color identity. */
export function MoodPicker({ value, onChange, multiple, compact }: { value: MoodId[]; onChange: (id: MoodId) => void; multiple?: boolean; compact?: boolean }) {
  return (
    <div className={cn("grid gap-2.5", compact ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 md:grid-cols-5")} role={multiple ? "group" : "radiogroup"} aria-label="Estados de ánimo">
      {MOODS.map((m, i) => {
        const active = value.includes(m.id);
        return (
          <motion.button
            key={m.id}
            type="button"
            role={multiple ? undefined : "radio"}
            aria-checked={multiple ? undefined : active}
            aria-pressed={multiple ? active : undefined}
            onClick={() => onChange(m.id)}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.035, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.97 }}
            data-cursor="button"
            className={cn(
              "group relative overflow-hidden rounded-2xl border text-left transition-colors duration-500",
              compact ? "p-3.5" : "p-5",
              active ? "border-white/25 text-fg" : "border-line bg-panel/70 text-fg hover:border-white/15",
            )}
          >
            <span
              aria-hidden
              className={cn("absolute inset-0 transition-opacity duration-500", active ? "opacity-100" : "opacity-0 group-hover:opacity-60")}
              style={{ background: `radial-gradient(120% 120% at 0% 0%, ${m.colors[0]}55, transparent 55%), radial-gradient(120% 120% at 100% 100%, ${m.colors[1]}55, transparent 60%)` }}
            />
            <span aria-hidden className="absolute right-3 top-3 size-2 rounded-full" style={{ background: `linear-gradient(135deg, ${m.colors[0]}, ${m.colors[1]})` }} />
            <span className={cn("relative block font-heading font-extrabold tracking-tight", compact ? "text-base" : "text-xl")}>{m.label}</span>
            <span className="relative block text-[10px] uppercase tracking-[0.2em] text-subtle">{m.en}</span>
            {!compact && <span className="relative mt-2 block text-[12.5px] leading-snug text-soft">{m.line}</span>}
          </motion.button>
        );
      })}
    </div>
  );
}
