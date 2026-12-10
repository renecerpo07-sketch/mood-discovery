import { pageMeta } from "@/i18n/server";
import { CollectionDetail } from "./collection-detail";

export const generateMetadata = () => pageMeta("pages.collectionOne");

export default async function Page({ params }: PageProps<"/universe/[id]">) {
  const { id } = await params;
  return <CollectionDetail id={id} />;
}
