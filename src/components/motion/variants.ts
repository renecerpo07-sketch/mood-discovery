import type { Transition, Variants } from "motion/react";

/** MOOD motion language: slow-out curves, short distances, nothing bouncy on content. */
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

export const SPRING_SOFT: Transition = { type: "spring", stiffness: 160, damping: 22, mass: 0.6 };
export const SPRING_SNAPPY: Transition = { type: "spring", stiffness: 380, damping: 30, mass: 0.5 };

export type RevealKind = "fade" | "fade-up" | "fade-down" | "left" | "right" | "scale" | "blur" | "clip" | "clip-up";

const hidden: Record<RevealKind, Record<string, number | string>> = {
  fade: { opacity: 0 },
  "fade-up": { opacity: 0, y: 36 },
  "fade-down": { opacity: 0, y: -36 },
  left: { opacity: 0, x: -56 },
  right: { opacity: 0, x: 56 },
  scale: { opacity: 0, scale: 0.9 },
  blur: { opacity: 0, filter: "blur(14px)", y: 12 },
  clip: { opacity: 1, clipPath: "inset(0 100% 0 0 round 24px)" },
  "clip-up": { opacity: 1, clipPath: "inset(100% 0 0 0 round 24px)" },
};
const shown: Record<RevealKind, Record<string, number | string>> = {
  fade: { opacity: 1 },
  "fade-up": { opacity: 1, y: 0 },
  "fade-down": { opacity: 1, y: 0 },
  left: { opacity: 1, x: 0 },
  right: { opacity: 1, x: 0 },
  scale: { opacity: 1, scale: 1 },
  blur: { opacity: 1, filter: "blur(0px)", y: 0 },
  clip: { opacity: 1, clipPath: "inset(0 0% 0 0 round 24px)" },
  "clip-up": { opacity: 1, clipPath: "inset(0% 0 0 0 round 24px)" },
};

export function revealVariants(kind: RevealKind, duration = 0.9): Variants {
  return {
    hidden: hidden[kind],
    show: { ...shown[kind], transition: { duration, ease: EASE_OUT } },
  };
}

/** Reduced motion: everything becomes a quick fade. */
export const REDUCED: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2 } },
};

export const staggerParent = (stagger = 0.08, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});
