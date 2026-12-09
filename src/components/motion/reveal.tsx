"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { REDUCED, revealVariants, staggerParent, type RevealKind } from "./variants";

type Tag = "div" | "section" | "header" | "li" | "ul" | "ol" | "p" | "span" | "article" | "figure";

/** Reveals its content once when it enters the viewport. */
export function Reveal({
  children,
  kind = "fade-up",
  delay = 0,
  duration,
  className,
  as = "div",
  amount = 0.25,
}: {
  children: ReactNode;
  kind?: RevealKind;
  delay?: number;
  duration?: number;
  className?: string;
  as?: Tag;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  const v = reduce ? REDUCED : revealVariants(kind, duration);
  return (
    <Comp
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount, margin: "0px 0px -8% 0px" }}
      variants={{ hidden: v.hidden, show: { ...(v.show as object), transition: { ...((v.show as { transition?: object }).transition ?? {}), delay } } }}
    >
      {children}
    </Comp>
  );
}

/** Parent that staggers its <StaggerItem> children when it scrolls into view. */
export function Stagger({ children, className, stagger = 0.08, delay = 0, as = "div", amount = 0.15 }: { children: ReactNode; className?: string; stagger?: number; delay?: number; as?: Tag; amount?: number }) {
  const Comp = motion[as];
  return (
    <Comp className={className} initial="hidden" whileInView="show" viewport={{ once: true, amount }} variants={staggerParent(stagger, delay)}>
      {children}
    </Comp>
  );
}

export function StaggerItem({ children, className, kind = "fade-up", as = "div" }: { children: ReactNode; className?: string; kind?: RevealKind; as?: Tag }) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp className={cn(className)} variants={reduce ? REDUCED : revealVariants(kind, 0.8)}>
      {children}
    </Comp>
  );
}
