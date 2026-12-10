import Link from "next/link";
import { Logo } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <p className="font-heading text-[8rem] font-extrabold leading-none tracking-tighter text-line">404</p>
      <h1 className="font-heading text-2xl font-bold">{t("errorsx.notFoundTitle")}</h1>
      <p className="max-w-sm text-sm text-soft">{t("errorsx.notFoundText")}</p>
      <Button nativeButton={false} className="rounded-full" render={<Link href="/discover" />}>{t("errorsx.backDiscover")}</Button>
    </div>
  );
}
