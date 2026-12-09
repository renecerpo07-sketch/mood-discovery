"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "./variants";

/** Moves its children vertically at a different speed than the page. speed > 0 = slower (lags), < 0 = faster. */
export function Parallax({ children, speed = 0.15, className }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 100}%`, `${-speed * 100}%`]);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { y }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Cinematic image: revealed through a mask, scales 1.18 → 1, goes from blur to sharp,
 * then keeps a gentle vertical parallax while scrolling.
 */
export function ImageReveal({
  src,
  alt,
  className,
  imgClassName,
  from = "bottom",
  parallax = 0.08,
  rounded = "rounded-3xl",
  priority,
  children,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  from?: "bottom" | "left" | "right" | "center";
  parallax?: number;
  rounded?: string;
  priority?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-parallax * 100}%`, `${parallax * 100}%`]);
  const clip = {
    bottom: "inset(100% 0% 0% 0%)",
    left: "inset(0% 100% 0% 0%)",
    right: "inset(0% 0% 0% 100%)",
    center: "inset(18% 18% 18% 18%)",
  }[from];
  return (
    <motion.div
      ref={ref}
      className={cn("relative overflow-hidden bg-panel", rounded, className)}
      initial={reduce ? { opacity: 0 } : { clipPath: clip, opacity: 0.4 }}
      whileInView={reduce ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1.3, ease: EASE_OUT }}
    >
      {src && (
        <motion.div className="absolute inset-[-10%]" style={reduce ? undefined : { y }}>
          <motion.img
            src={src}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            className={cn("size-full object-cover", imgClassName)}
            initial={reduce ? false : { scale: 1.18, filter: "blur(16px)" }}
            whileInView={reduce ? undefined : { scale: 1, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.6, ease: EASE_OUT }}
          />
        </motion.div>
      )}
      {children}
    </motion.div>
  );
}

/** Thin brand-gradient bar showing page (or element) scroll progress. */
export function ScrollProgress({ className, target }: { className?: string; target?: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll(target ? { target, offset: ["start start", "end end"] } : undefined);
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  return <motion.div aria-hidden style={{ scaleX }} className={cn("fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-mood-gradient", className)} />;
}

/**
 * Horizontal rail with native scrolling (touch, trackpad, shift+wheel), scroll snapping,
 * arrow buttons and a progress line. A vertical wheel over the rail scrolls it sideways
 * only while it can still move in that direction, so the page never gets stuck.
 */
export function HorizontalScroller({ children, className, label, itemClassName }: { children: ReactNode; className?: string; label: string; itemClassName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? el.scrollLeft / max : 0);
      setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 });
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) return; // native horizontal gesture
      const max = el.scrollWidth - el.clientWidth;
      const goingRight = e.deltaY > 0;
      if ((goingRight && el.scrollLeft >= max - 2) || (!goingRight && el.scrollLeft <= 2)) return; // let the page scroll
      e.preventDefault();
      el.scrollBy({ left: e.deltaY * 1.1, behavior: "auto" });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      el.removeEventListener("wheel", onWheel);
      ro.disconnect();
    };
  }, []);

  const page = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });

  return (
    <div className={cn("relative", className)}>
      <div ref={ref} role="region" aria-label={label} tabIndex={0} className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 outline-none md:-mx-10 md:scroll-px-10 md:px-10">
        {Array.isArray(children)
          ? children.map((c, i) => (
              <div key={i} className={cn("shrink-0 snap-start", itemClassName)}>
                {c}
              </div>
            ))
          : children}
      </div>
      <div className="mt-5 flex items-center gap-4">
        <div className="relative h-px flex-1 overflow-hidden bg-line" aria-hidden>
          <motion.div className="absolute inset-y-0 left-0 bg-mood-gradient" style={{ width: `${Math.max(8, progress * 100)}%` }} />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label="Anterior" data-cursor="button" className="flex size-9 items-center justify-center rounded-full border border-line text-soft transition hover:border-violet hover:text-fg disabled:opacity-30">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label="Siguiente" data-cursor="button" className="flex size-9 items-center justify-center rounded-full border border-line text-soft transition hover:border-violet hover:text-fg disabled:opacity-30">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Maps a section's scroll progress to a value; handy for sticky storytelling. */
export function useSectionProgress(ref: React.RefObject<HTMLElement | null>): MotionValue<number> {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return scrollYProgress;
}
