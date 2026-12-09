import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const metadata: Metadata = { title: "Book Finder" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Book Finder" title="Libros" lead="Google Books y Open Library: busca por título, autor, ISBN, temática, editorial o idioma." />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="books" />
      </Suspense>
    </>
  );
}
