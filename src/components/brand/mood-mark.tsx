"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { MARK, WORD_OO, BRAND } from "./geometry";

type Tone = "default" | "inverse";

/** default: light rings for the dark UI · inverse: dark rings for light surfaces. */
const ringClass: Record<Tone, string> = { default: "stroke-fg", inverse: "stroke-canvas" };

function LensGradient({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={BRAND.violet} />
        <stop offset="1" stopColor={BRAND.pink} />
      </linearGradient>
    </defs>
  );
}

/** The MOOD symbol: two rings and their intersection. */
export function MoodMark({ className, tone = "default", title }: { className?: string; tone?: Tone; title?: string }) {
  const g = MARK;
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox={`0 0 ${g.width} ${g.height}`} className={cn("shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <LensGradient id={id} />
      <path d={g.lens} fill={`url(#${id})`} />
      <circle cx={g.cx1} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={ringClass[tone]} />
      <circle cx={g.cx2} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={ringClass[tone]} />
    </svg>
  );
}

/**
 * The wordmark: "M", the intersecting double O, "D" — set in Manrope ExtraBold.
 * On hover the two rings drift apart and back.
 */
export function Wordmark({ className, tone = "default" }: { className?: string; tone?: Tone }) {
  const g = WORD_OO;
  const id = useId().replace(/:/g, "");
  return (
    <span className={cn("inline-flex items-center font-heading font-extrabold leading-none tracking-[-0.04em]", tone === "default" ? "text-fg" : "text-canvas", className)}>
      <span aria-hidden>M</span>
      <svg viewBox={`0 0 ${g.width} ${g.height}`} aria-hidden className="mx-[0.035em] h-[0.74em] w-auto overflow-visible">
        <LensGradient id={id} />
        <path d={g.lens} fill={`url(#${id})`} className="transition-opacity duration-500 group-hover:opacity-0" />
        <circle cx={g.cx1} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={cn(ringClass[tone], "transition-transform duration-500 ease-out group-hover:-translate-x-[2px]")} />
        <circle cx={g.cx2} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={cn(ringClass[tone], "transition-transform duration-500 ease-out group-hover:translate-x-[2px]")} />
      </svg>
      <span aria-hidden>D</span>
      <span className="sr-only">MOOD</span>
    </span>
  );
}
