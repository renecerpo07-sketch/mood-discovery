import { cn } from "@/lib/utils";

/** Slow-moving aurora made of blurred gradient blobs. Pure CSS; stops with reduced motion. */
export function Aurora({ className, colors = ["var(--tone)", "var(--tone-2)", "color-mix(in srgb, var(--tone) 50%, var(--tone-2))"], intensity = 0.55 }: { className?: string; colors?: [string, string, string] | string[]; intensity?: number }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="absolute -left-[15%] -top-[25%] h-[75%] w-[65%] rounded-full blur-[110px]"
        style={{ background: colors[0], opacity: intensity * 0.6, animation: "mood-aurora 26s ease-in-out infinite" }}
      />
      <div
        className="absolute -right-[12%] top-[5%] h-[65%] w-[55%] rounded-full blur-[120px]"
        style={{ background: colors[1], opacity: intensity * 0.42, animation: "mood-aurora 32s ease-in-out infinite reverse" }}
      />
      <div
        className="absolute bottom-[-30%] left-[25%] h-[70%] w-[60%] rounded-full blur-[130px]"
        style={{ background: colors[2] ?? colors[0], opacity: intensity * 0.38, animation: "mood-aurora 38s ease-in-out infinite" }}
      />
    </div>
  );
}

/** Deterministic pseudo-random so server and client render the same particles. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/** Tiny floating dust particles rising slowly. CSS-only, ~0 runtime cost. */
export function Particles({ count = 36, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {Array.from({ length: count }).map((_, i) => {
        const size = 1 + rand(i) * 2.5;
        const style = {
          left: `${rand(i + 1) * 100}%`,
          top: `${60 + rand(i + 2) * 60}%`,
          width: size,
          height: size,
          animation: `mood-particle ${14 + rand(i + 3) * 18}s linear ${-rand(i + 4) * 30}s infinite`,
          "--dx": `${(rand(i + 5) - 0.5) * 120}px`,
          "--o": 0.25 + rand(i + 6) * 0.55,
          background: i % 3 === 0 ? "var(--tone-2)" : i % 3 === 1 ? "var(--tone)" : "var(--mood-fg)",
        } as React.CSSProperties;
        return <span key={i} className="absolute rounded-full" style={style} />;
      })}
    </div>
  );
}

/** Fine grid that fades out toward the edges, for depth behind hero content. */
export function GridGlow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{
        backgroundImage: "linear-gradient(rgba(248,247,252,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(248,247,252,0.04) 1px, transparent 1px)",
        backgroundSize: "64px 64px",
        maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, #000 20%, transparent 75%)",
        WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, #000 20%, transparent 75%)",
      }}
    />
  );
}
