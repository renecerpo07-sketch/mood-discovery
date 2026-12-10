import { Suspense } from "react";
import { PageHeader } from "@/components/layout/primitives";
import { PhotoSkeleton } from "@/components/inspiration/photo-card";
import { getT, pageMeta } from "@/i18n/server";
import { Inspiration } from "./inspiration";

export const generateMetadata = () => pageMeta("nav.inspiration", "inspiration.lead");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.inspiration")} title={t("inspiration.title")} lead={t("inspiration.lead")} />
      <Suspense fallback={<PhotoSkeleton />}>
        <Inspiration />
      </Suspense>
    </>
  );
}
