import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodMatch } from "./mood-match";

export const metadata: Metadata = { title: "Mood Match" };

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Mood Match"
        title="¿Cuánto se parecen?"
        lead="Compara dos obras —del mismo tipo o de mundos distintos— y descubre qué comparten, en qué se separan y cuál encaja mejor contigo."
      />
      <Suspense fallback={<GridSkeleton count={2} />}>
        <MoodMatch />
      </Suspense>
    </>
  );
}
