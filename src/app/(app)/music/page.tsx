import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const metadata: Metadata = { title: "Music Finder" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Music Finder" title="Música" lead="Canciones, artistas y álbumes del catálogo de Deezer. Escucha 30 segundos aquí y la canción completa en Deezer o YouTube." />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="music" />
      </Suspense>
    </>
  );
}
