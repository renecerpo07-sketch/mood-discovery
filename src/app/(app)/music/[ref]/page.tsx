import type { Metadata } from "next";
import { DetailView, detailMetadata } from "@/components/layout/detail-view";

export async function generateMetadata({ params }: PageProps<"/music/[ref]">): Promise<Metadata> {
  return detailMetadata((await params).ref);
}

export default async function Page({ params }: PageProps<"/music/[ref]">) {
  return <DetailView refParam={(await params).ref} category="music" />;
}
