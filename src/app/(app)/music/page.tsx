import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { CatalogFinder } from "@/components/search/catalog-finder";

export const generateMetadata = () => pageMeta("nav.music", "pages.music.lead");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.music")} title={t("pages.music.title")} lead={t("pages.music.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <CatalogFinder category="music" />
      </Suspense>
    </>
  );
}
