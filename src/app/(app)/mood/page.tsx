import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodExplorer } from "./mood-explorer";

export const metadata: Metadata = { title: "Mood Explorer" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Mood Explorer" title="¿Cómo te sientes hoy?" lead="Elige un estado de ánimo y MOOD reúne música, películas, series y libros que lo acompañan. Cada elección explica su conexión con lo que sientes." />
      <Suspense fallback={<GridSkeleton />}>
        <MoodExplorer />
      </Suspense>
    </>
  );
}
