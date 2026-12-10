"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useFinePointer } from "./interactive";

type Mode = "default" | "link" | "button" | "card" | "text" | "hidden";

/**
 * Desktop-only cursor: a precise dot plus a ring that follows with spring interpolation.
 * Elements opt into states with data attributes:
 *   data-cursor="card" | "button" | "link"      data-cursor-label="VIEW DETAILS"
 * Links and buttons are detected automatically. Native behaviour (clicks, focus, selection)
 * is untouched: both layers are pointer-events: none, and text fields keep the I-beam.
 */
export function CustomCursor() {
  const enabled = useFinePointer();
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 260, damping: 26, mass: 0.5 });
  const ry = useSpring(y, { stiffness: 260, damping: 26, mass: 0.5 });
  const [mode, setMode] = useState<Mode>("default");
  const [label, setLabel] = useState<string | null>(null);
  const [down, setDown] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-mood-cursor");
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const t = e.target as Element | null;
      if (!t?.closest) return;
      const field = t.closest("input, textarea, select, [contenteditable='true']");
      if (field) {
        setMode("text");
        setLabel(null);
        return;
      }
      const tagged = t.closest<HTMLElement>("[data-cursor]");
      if (tagged) {
        setMode((tagged.dataset.cursor as Mode) || "link");
        setLabel(tagged.dataset.cursorLabel ?? null);
        return;
      }
      const clickable = t.closest("a, button, [role='button'], label, summary");
      setMode(clickable ? (clickable.tagName === "A" ? "link" : "button") : "default");
      setLabel(null);
    };
    const onDown = () => setDown(true);
    const onUp = () => setDown(false);
    const onLeave = () => setVisible(false);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.documentElement.classList.remove("has-mood-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const ring = {
    default: { size: 34, bg: "rgba(0,0,0,0)", border: "color-mix(in srgb, var(--mood-fg) 45%, transparent)" },
    link: { size: 48, bg: "color-mix(in srgb, var(--tone) 10%, transparent)", border: "var(--tone)" },
    button: { size: 56, bg: "color-mix(in srgb, var(--tone) 14%, transparent)", border: "var(--tone-2)" },
    card: { size: label ? 104 : 80, bg: "color-mix(in srgb, var(--mood-canvas) 60%, transparent)", border: "var(--tone)" },
    text: { size: 4, bg: "rgba(0,0,0,0)", border: "rgba(0,0,0,0)" },
    hidden: { size: 0, bg: "rgba(0,0,0,0)", border: "rgba(0,0,0,0)" },
  }[mode];

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]" style={{ opacity: visible ? 1 : 0, transition: "opacity .2s" }}>
      <motion.div className="absolute left-0 top-0" style={{ x: rx, y: ry }}>
        <motion.div
          className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-[2px]"
          animate={{ width: ring.size, height: ring.size, backgroundColor: ring.bg, borderColor: ring.border, scale: down ? 0.82 : 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
        >
          <AnimatePresence>
            {mode === "card" && label && (
              <motion.span
                key={label}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                className="px-2 text-center font-heading text-[9px] font-bold uppercase leading-tight tracking-[0.18em] text-fg"
              >
                {label}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
      <motion.div className="absolute left-0 top-0" style={{ x, y }}>
        <motion.div
          className="size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg"
          animate={{ scale: mode === "text" || mode === "card" ? 0 : down ? 0.6 : 1 }}
          transition={{ duration: 0.15 }}
        />
      </motion.div>
    </div>
  );
}
