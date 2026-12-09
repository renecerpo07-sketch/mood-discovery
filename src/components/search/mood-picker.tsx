"use client";

import { motion } from "motion/react";
import { MOODS, type MoodId } from "@/lib/recommendations/moods";
import { cn } from "@/lib/utils";

/** Editorial mood selector — typographic tiles, no stock imagery. */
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
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03, duration: 0.4 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
              "group relative overflow-hidden rounded-2xl border text-left transition-colors",
              compact ? "p-3.5" : "p-5",
              active ? "border-charcoal bg-charcoal text-ivory" : "border-sand bg-paper text-charcoal hover:border-taupe",
            )}
          >
            <span className={cn("block font-heading font-extrabold tracking-tight", compact ? "text-base" : "text-xl")}>{m.label}</span>
            {!compact && <span className={cn("mt-1.5 block text-[12.5px] leading-snug", active ? "text-sand" : "text-mocha")}>{m.line}</span>}
            <span className={cn("absolute right-3 top-3 font-heading text-[10px] tabular-nums", active ? "text-taupe" : "text-sand")}>{String(i + 1).padStart(2, "0")}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
