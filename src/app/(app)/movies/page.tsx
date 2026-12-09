import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const metadata: Metadata = { title: "Movie Finder" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Movie Finder" title="Películas" lead="Busca por título, actor o director; explora por género, año, idioma y valoración." />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="movies" />
      </Suspense>
    </>
  );
}
