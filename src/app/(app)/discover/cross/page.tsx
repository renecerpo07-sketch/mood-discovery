import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { CrossDiscovery } from "./cross-discovery";

export const metadata: Metadata = { title: "Cross Discovery" };

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Cross Discovery"
        title="Una obra, cuatro caminos."
        lead="Elige algo que te guste y MOOD lo conecta con canciones, películas, series y libros que comparten su atmósfera y sus temas. Las conexiones salen de metadatos reales: géneros, temáticas, época e idioma."
      />
      <Suspense fallback={<GridSkeleton />}>
        <CrossDiscovery />
      </Suspense>
    </>
  );
}
