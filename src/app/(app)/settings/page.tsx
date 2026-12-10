import { PageHeader } from "@/components/layout/primitives";
import { SettingsForm } from "./settings-form";
import { getT, pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("nav.settings");

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.settings")} title={t("settings.title")} />
      <SettingsForm />
    </>
  );
}
