import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { DiscoverResults } from "./results";

export const generateMetadata = () => pageMeta("nav.discover");

export default async function DiscoverPage() {
  const t = await getT();
  return (
    <>
      <PageHeader
        eyebrow={t("discoverx.eyebrow")}
        title={t("discoverx.title")}
        lead={t("discoverx.lead")}
      />
      <Suspense fallback={<GridSkeleton />}>
        <DiscoverResults />
      </Suspense>
    </>
  );
}
