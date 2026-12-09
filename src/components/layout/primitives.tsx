/* eslint-disable @next/next/no-img-element -- remote covers come from 4 providers and many CDNs; plain lazy <img> keeps them simple and quota-free */
import Link from "next/link";
import { AlertCircle, Disc3, BookOpen, Clapperboard, Tv, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/content";
import { Button } from "@/components/ui/button";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-baseline gap-1 font-heading text-[22px] font-extrabold tracking-[-0.06em] text-charcoal", className)} aria-label="MOOD, inicio">
      MOOD
      <span className="size-1.5 rounded-full bg-mocha transition-transform duration-500 group-hover:scale-150" />
    </Link>
  );
}

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  music: Disc3,
  movies: Clapperboard,
  series: Tv,
  books: BookOpen,
};

export function Cover({
  src,
  alt,
  category,
  className,
  rounded = "rounded-xl",
  priority,
}: {
  src?: string | null;
  alt: string;
  category: Category;
  className?: string;
  rounded?: string;
  priority?: boolean;
}) {
  const Icon = CATEGORY_ICON[category];
  return (
    <div className={cn("relative overflow-hidden bg-sand/60", rounded, className)}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-taupe">
          <Icon className="size-6" strokeWidth={1.3} />
          <span className="line-clamp-3 font-heading text-xs font-semibold text-mocha">{alt}</span>
        </div>
      )}
    </div>
  );
}

export function SectionHeader({ eyebrow, title, action, className }: { eyebrow?: string; title: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="font-heading text-xl font-bold text-charcoal md:text-2xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-10 border-b border-sand pb-8">
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h1 className="max-w-3xl text-balance font-heading text-4xl font-extrabold tracking-[-0.04em] text-charcoal md:text-5xl">{title}</h1>
      {lead && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-mocha">{lead}</p>}
      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sand bg-paper/60 px-6 py-14 text-center">
      {Icon && <Icon className="mb-4 size-7 text-taupe" strokeWidth={1.3} />}
      <p className="font-heading text-base font-bold text-charcoal">{title}</p>
      {text && <p className="mt-1.5 max-w-sm text-sm text-mocha">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-sand bg-paper px-5 py-4 text-sm text-mocha">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="flex-1">
        <p>{message}</p>
        {onRetry && (
          <Button variant="link" className="h-auto p-0 text-charcoal" onClick={onRetry}>
            Reintentar
          </Button>
        )}
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 10, aspect = "aspect-[2/3]" }: { count?: number; aspect?: string }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className={cn("animate-pulse rounded-xl bg-sand/60", aspect)} />
          <div className="h-3 w-3/4 animate-pulse rounded bg-sand/60" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-sand/40" />
        </div>
      ))}
    </div>
  );
}

export function Chip({ active, children, onClick, className }: { active?: boolean; children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
        active ? "border-charcoal bg-charcoal text-ivory" : "border-sand bg-paper text-mocha hover:border-taupe hover:text-charcoal",
        className,
      )}
    >
      {children}
    </button>
  );
}
