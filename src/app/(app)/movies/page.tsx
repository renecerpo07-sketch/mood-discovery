import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const generateMetadata = () => pageMeta("nav.movies", "pages.movies.lead");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.movies")} title={t("pages.movies.title")} lead={t("pages.movies.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="movies" />
      </Suspense>
    </>
  );
}
