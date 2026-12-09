import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/primitives";
import { Universe } from "./universe";

export const metadata: Metadata = { title: "My Universe" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="My Universe" title="Tu biblioteca personal." lead="Todo lo que guardaste, lo que tienes pendiente y las colecciones que vas construyendo." />
      <Universe />
    </>
  );
}
