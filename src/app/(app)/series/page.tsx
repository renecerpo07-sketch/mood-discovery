import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const generateMetadata = () => pageMeta("nav.series", "pages.series.lead");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.series")} title={t("pages.series.title")} lead={t("pages.series.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="series" />
      </Suspense>
    </>
  );
}
