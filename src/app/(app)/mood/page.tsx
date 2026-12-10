import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { getT, pageMeta } from "@/i18n/server";
import { MoodExplorer } from "./mood-explorer";

export const generateMetadata = () => pageMeta("nav.mood", "moodx.lead");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.mood")} title={t("moodx.title")} lead={t("moodx.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <MoodExplorer />
      </Suspense>
    </>
  );
}
