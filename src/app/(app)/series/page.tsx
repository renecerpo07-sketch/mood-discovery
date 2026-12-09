import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const metadata: Metadata = { title: "Series Finder" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Series Finder" title="Series" lead="Series de todo el mundo: populares, mejor valoradas, por género, año o por sus creadores y reparto." />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="series" />
      </Suspense>
    </>
  );
}
