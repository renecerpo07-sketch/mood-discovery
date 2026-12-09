import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/primitives";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Ajustes" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Ajustes" title="Tu cuenta y tus preferencias." />
      <SettingsForm />
    </>
  );
}
