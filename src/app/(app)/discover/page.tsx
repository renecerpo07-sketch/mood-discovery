import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { DiscoverResults } from "./results";

export const metadata: Metadata = { title: "Descubrir" };

export default function DiscoverPage() {
  return (
    <>
      <PageHeader
        eyebrow="Buscador universal"
        title="Todo lo que te gusta, en un solo lugar."
        lead="Escribe una canción, película, serie o libro. MOOD busca en los cuatro catálogos a la vez; abre cualquier resultado para ver contenido parecido."
      />
      <Suspense fallback={<GridSkeleton />}>
        <DiscoverResults />
      </Suspense>
    </>
  );
}
