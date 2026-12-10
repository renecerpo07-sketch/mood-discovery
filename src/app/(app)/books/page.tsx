import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const generateMetadata = () => pageMeta("nav.books", "pages.books.lead");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.books")} title={t("pages.books.title")} lead={t("pages.books.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="books" />
      </Suspense>
    </>
  );
}
