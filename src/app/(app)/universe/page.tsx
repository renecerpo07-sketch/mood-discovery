import { PageHeader } from "@/components/layout/primitives";
import { Universe } from "./universe";
import { getT, pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("nav.collection");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.collection")} title={t("pages.collection.title")} lead={t("pages.collection.lead")} />
      <Universe />
    </>
  );
}
