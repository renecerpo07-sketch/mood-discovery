import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodMatch } from "./mood-match";
import { MoodBuilder } from "./mood-builder";

export const metadata: Metadata = { title: "Mood Match" };

export default function Page() {
  return (
    <div className="space-y-24">
      <div>
        <PageHeader
          eyebrow="Mood Match"
          title="Tu combinación perfecta"
          lead="Elige cómo te sientes, qué quieres, cuánta energía tienes y qué experiencia buscas. MOOD lo cruza con catálogos reales."
        />
        <MoodBuilder />
      </div>
      <div>
        <PageHeader
          eyebrow="Comparador"
          title="¿Cuánto se parecen?"
          lead="Compara dos obras —del mismo tipo o de mundos distintos— y descubre qué comparten y cuál encaja mejor contigo."
        />
        <Suspense fallback={<GridSkeleton count={2} />}>
          <MoodMatch />
        </Suspense>
      </div>
    </div>
  );
}
