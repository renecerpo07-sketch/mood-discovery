import type { Metadata } from "next";
import { CollectionDetail } from "./collection-detail";

export const metadata: Metadata = { title: "Colección" };

export default async function Page({ params }: PageProps<"/universe/[id]">) {
  const { id } = await params;
  return <CollectionDetail id={id} />;
}
