import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { CrossDiscovery } from "./cross-discovery";

export const generateMetadata = () => pageMeta("nav.cross");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader
        eyebrow={t("nav.cross")}
        title={t("crossx.title")}
        lead={t("crossx.lead")}
      />
      <Suspense fallback={<GridSkeleton />}>
        <CrossDiscovery />
      </Suspense>
    </>
  );
}
