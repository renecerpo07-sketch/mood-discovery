import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodMatch } from "./mood-match";
import { getT, pageMeta } from "@/i18n/server";
import { MoodBuilder } from "./mood-builder";

export const generateMetadata = () => pageMeta("nav.match");

export default async function Page() {
  const t = await getT();
  return (
    <div className="space-y-24">
      <div>
        <PageHeader
          eyebrow={t("nav.match")}
          title={t("matchx.title")}
          lead={t("matchx.lead")}
        />
        <MoodBuilder />
      </div>
      <div>
        <PageHeader
          eyebrow={t("matchx.comparator")}
          title={t("matchx.compareTitle")}
          lead={t("matchx.compareLead")}
        />
        <Suspense fallback={<GridSkeleton count={2} />}>
          <MoodMatch />
        </Suspense>
      </div>
    </div>
  );
}
