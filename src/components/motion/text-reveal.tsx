"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "./variants";

type Tag = "h1" | "h2" | "h3" | "p" | "span";

/**
 * Word- or character-level reveal: each piece rises from a mask and comes into focus.
 * Screen readers get the plain text once (pieces are aria-hidden).
 */
export function TextReveal({
  text,
  as = "h2",
  by = "word",
  className,
  delay = 0,
  stagger,
  gradientWords = [],
  inView = true,
}: {
  text: string;
  as?: Tag;
  by?: "word" | "char";
  className?: string;
  delay?: number;
  stagger?: number;
  /** Words (exact match, punctuation included) painted with the brand gradient. */
  gradientWords?: string[];
  /** false = animate on mount instead of on scroll. */
  inView?: boolean;
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  // Chinese/Japanese have no spaces: treat every character as a wrappable piece.
  const cjk = /[぀-ヿ㐀-鿿豈-﫿]/.test(text) && !text.includes(" ");
  const words = cjk ? Array.from(text) : text.split(" ");
  const gradIdx = new Set<number>();
  if (cjk) {
    for (const g of gradientWords) {
      const at = text.indexOf(g);
      if (g && at >= 0) for (let c = 0; c < Array.from(g).length; c++) gradIdx.add(Array.from(text.slice(0, at)).length + c);
    }
  }
  const step = stagger ?? (by === "char" ? 0.022 : 0.07);
  const trigger = inView ? { whileInView: "show", viewport: { once: true, amount: 0.5 } } : { animate: "show" };

  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{text}</Plain>;
  }

  let i = 0;
  return (
    <Comp className={cn("text-balance", className)} initial="hidden" {...trigger} transition={{ staggerChildren: step, delayChildren: delay }} aria-label={text}>
      {words.map((w, wi) => {
        const grad = cjk ? gradIdx.has(wi) : gradientWords.includes(w);
        const pieces = by === "char" ? Array.from(w) : [w];
        return (
          <span key={wi} aria-hidden className="inline-block whitespace-nowrap">
            {pieces.map((p) => {
              const k = i++;
              return (
                <span key={k} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                  <motion.span
                    className={cn("inline-block will-change-transform", grad && "gradient-text gradient-text-animate")}
                    variants={{
                      hidden: { y: "105%", opacity: 0, filter: "blur(8px)" },
                      show: { y: "0%", opacity: 1, filter: "blur(0px)", transition: { duration: 0.9, ease: EASE_OUT } },
                    }}
                  >
                    {p}
                  </motion.span>
                </span>
              );
            })}
            {!cjk && wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        );
      })}
    </Comp>
  );
}
