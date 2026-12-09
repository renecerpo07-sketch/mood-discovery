import type { Metadata } from "next";
import { DetailView, detailMetadata } from "@/components/layout/detail-view";

export async function generateMetadata({ params }: PageProps<"/series/[ref]">): Promise<Metadata> {
  return detailMetadata((await params).ref);
}

export default async function Page({ params }: PageProps<"/series/[ref]">) {
  return <DetailView refParam={(await params).ref} category="series" />;
}
