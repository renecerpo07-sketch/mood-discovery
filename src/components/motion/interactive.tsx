"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** true only for a mouse/trackpad (fine pointer + hover) and when motion is allowed. */
export function useFinePointer() {
  const reduce = useReducedMotion();
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setFine(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return fine && !reduce;
}

/** Pulls its child slightly toward the cursor. Inert on touch and with reduced motion. */
export function Magnetic({ children, strength = 0.3, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const enabled = useFinePointer();
  const x = useSpring(0, { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 18, mass: 0.4 });
  const onMove = (e: React.PointerEvent) => {
    if (!enabled || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.span ref={ref} onPointerMove={onMove} onPointerLeave={reset} style={{ x, y }} className={cn("inline-flex", className)}>
      {children}
    </motion.span>
  );
}

/**
 * 3D tilt surface: rotates toward the cursor with perspective, casts a moving shadow and
 * a light reflection (spotlight). Springs back on leave. Flat on touch / reduced motion.
 */
export function TiltCard({
  children,
  className,
  max = 9,
  glare = true,
  scale = 1.02,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  glare?: boolean;
  scale?: number;
}) {
  const enabled = useFinePointer();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const hover = useSpring(0, { stiffness: 200, damping: 24 });
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), { stiffness: 180, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), { stiffness: 180, damping: 18 });
  const s = useTransform(hover, [0, 1], [1, scale]);
  const lx = useTransform(px, (v) => `${v * 100}%`);
  const ly = useTransform(py, (v) => `${v * 100}%`);
  const shadowX = useTransform(px, [0, 1], [18, -18]);
  const shadowY = useTransform(py, [0, 1], [18, 2]);
  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${lx} ${ly}, rgba(255,255,255,0.18), rgba(196,181,253,0.06) 35%, transparent 60%)`;
  const shadow = useMotionTemplate`${shadowX}px ${shadowY}px 50px -18px rgba(124, 58, 237, 0.45), 0 20px 40px -24px rgba(0,0,0,0.8)`;

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled) return;
      const r = e.currentTarget.getBoundingClientRect();
      px.set((e.clientX - r.left) / r.width);
      py.set((e.clientY - r.top) / r.height);
    },
    [enabled, px, py],
  );

  return (
    <div style={{ perspective: 900 }} className={cn("[transform-style:preserve-3d]", className)}>
      <motion.div
        onPointerMove={onMove}
        onPointerEnter={() => enabled && hover.set(1)}
        onPointerLeave={() => {
          px.set(0.5);
          py.set(0.5);
          hover.set(0);
        }}
        style={enabled ? { rotateX: rx, rotateY: ry, scale: s } : undefined}
        className="relative h-full w-full rounded-[inherit] will-change-transform [transform-style:preserve-3d]"
      >
        {enabled && <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ boxShadow: shadow, opacity: hover }} />}
        {children}
        {enabled && glare && <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] mix-blend-soft-light" style={{ background: glareBg, opacity: hover }} />}
      </motion.div>
    </div>
  );
}

/** Soft spotlight that follows the cursor inside a surface (for panels and bento tiles). */
export function Spotlight({ children, className, color = "rgba(167,139,250,0.16)" }: { children: ReactNode; className?: string; color?: string }) {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const bg = useMotionTemplate`radial-gradient(500px circle at ${x}px ${y}px, ${color}, transparent 55%)`;
  return (
    <div
      className={cn("group/spot relative overflow-hidden", className)}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left);
        y.set(e.clientY - r.top);
      }}
    >
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/spot:opacity-100" style={{ background: bg }} />
      {children}
    </div>
  );
}

/** Click ripple: returns a handler and the ripple nodes to render inside a relative, overflow-hidden element. */
export function useRipple() {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);
  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const id = Date.now() + Math.random();
    setRipples((rs) => [...rs, { id, x: e.clientX - r.left, y: e.clientY - r.top, size }]);
    window.setTimeout(() => setRipples((rs) => rs.filter((x) => x.id !== id)), 700);
  }, []);
  const nodes = ripples.map((r) => (
    <motion.span
      key={r.id}
      aria-hidden
      className="pointer-events-none absolute rounded-full bg-white/35"
      style={{ left: r.x - r.size / 2, top: r.y - r.size / 2, width: r.size, height: r.size }}
      initial={{ scale: 0, opacity: 0.6 }}
      animate={{ scale: 1, opacity: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    />
  ));
  return { onPointerDown, nodes };
}
