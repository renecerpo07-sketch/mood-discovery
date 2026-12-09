"use client";

import { ContentCard } from "@/components/cards/content-card";
import { HorizontalScroller } from "@/components/motion/scroll";
import { Reveal } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { cn } from "@/lib/utils";
import type { ContentItem } from "@/types/content";

/**
 * Horizontal discovery rail: scroll-revealed heading plus a wheel/touch-friendly scroller
 * (snap, arrows, progress line) of interactive cards.
 */
export function Rail({
  title,
  eyebrow,
  items,
  action,
  showCategory,
  wide,
  className,
}: {
  title: string;
  eyebrow?: string;
  items: ContentItem[];
  action?: React.ReactNode;
  showCategory?: boolean;
  wide?: boolean;
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <section className={cn("relative", className)}>
      <div className="mb-7 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <Reveal kind="fade" className="eyebrow mb-2 !text-lavender">
              {eyebrow}
            </Reveal>
          )}
          <TextReveal as="h2" text={title} className="font-heading text-2xl font-extrabold tracking-[-0.03em] text-fg md:text-[2.1rem]" />
        </div>
        {action}
      </div>
      <HorizontalScroller label={title} itemClassName={wide ? "w-[168px] md:w-[216px]" : "w-[150px] md:w-[190px]"}>
        {items.map((item, i) => (
          <ContentCard key={item.ref} item={item} index={i} showCategory={showCategory} />
        ))}
      </HorizontalScroller>
    </section>
  );
}
