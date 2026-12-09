"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentCard } from "@/components/cards/content-card";
import { SectionHeader } from "@/components/layout/primitives";
import { cn } from "@/lib/utils";
import type { ContentItem } from "@/types/content";

/** Horizontal, scroll-snapping carousel with keyboard-accessible arrows. */
export function Rail({ title, eyebrow, items, action, showCategory, wide }: { title: string; eyebrow?: string; items: ContentItem[]; action?: React.ReactNode; showCategory?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items.length]);

  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });

  if (!items.length) return null;
  return (
    <section className="relative">
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        action={
          <div className="flex items-center gap-2">
            {action}
            <div className="hidden gap-1 md:flex">
              <Button variant="outline" size="icon" className="rounded-full bg-paper" onClick={() => scroll(-1)} disabled={edges.start} aria-label="Anterior">
                <ArrowLeft />
              </Button>
              <Button variant="outline" size="icon" className="rounded-full bg-paper" onClick={() => scroll(1)} disabled={edges.end} aria-label="Siguiente">
                <ArrowRight />
              </Button>
            </div>
          </div>
        }
      />
      <div ref={ref} className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 md:-mx-0 md:px-0">
        {items.map((item, i) => (
          <ContentCard key={item.ref} item={item} index={i} showCategory={showCategory} className={cn("shrink-0 snap-start", wide ? "w-44 md:w-52" : "w-36 md:w-44")} />
        ))}
      </div>
    </section>
  );
}
