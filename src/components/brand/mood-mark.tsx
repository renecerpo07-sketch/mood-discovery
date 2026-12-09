import { cn } from "@/lib/utils";
import { MARK, WORD_OO } from "./geometry";

type Tone = "dark" | "light";

const tones: Record<Tone, { ring: string; lens: string }> = {
  dark: { ring: "stroke-charcoal", lens: "fill-mocha" },
  light: { ring: "stroke-ivory", lens: "fill-taupe" },
};

/** The MOOD symbol: two rings and their intersection. */
export function MoodMark({ className, tone = "dark", title }: { className?: string; tone?: Tone; title?: string }) {
  const g = MARK;
  const t = tones[tone];
  return (
    <svg viewBox={`0 0 ${g.width} ${g.height}`} className={cn("shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={g.lens} className={t.lens} />
      <circle cx={g.cx1} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={t.ring} />
      <circle cx={g.cx2} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={t.ring} />
    </svg>
  );
}

/**
 * The wordmark: "M", the intersecting double O, "D" — set in Manrope ExtraBold.
 * On hover the two rings drift apart and back (the only motion the brand uses).
 */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: Tone }) {
  const g = WORD_OO;
  const t = tones[tone];
  return (
    <span className={cn("inline-flex items-center font-heading font-extrabold leading-none tracking-[-0.04em]", tone === "dark" ? "text-charcoal" : "text-ivory", className)}>
      <span aria-hidden>M</span>
      <svg viewBox={`0 0 ${g.width} ${g.height}`} aria-hidden className="mx-[0.035em] h-[0.74em] w-auto overflow-visible">
        <path d={g.lens} className={cn(t.lens, "transition-opacity duration-500 group-hover:opacity-0")} />
        <circle cx={g.cx1} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={cn(t.ring, "transition-transform duration-500 ease-out group-hover:-translate-x-[2px]")} />
        <circle cx={g.cx2} cy={g.cy} r={g.r} fill="none" strokeWidth={g.stroke} className={cn(t.ring, "transition-transform duration-500 ease-out group-hover:translate-x-[2px]")} />
      </svg>
      <span aria-hidden>D</span>
      <span className="sr-only">MOOD</span>
    </span>
  );
}
