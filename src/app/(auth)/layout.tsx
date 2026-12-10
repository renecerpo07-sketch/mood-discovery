import Link from "next/link";
import { Logo } from "@/components/layout/primitives";
import { getT } from "@/i18n/server";
import { Aurora, Particles } from "@/components/motion/backgrounds";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const t = await getT();
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 md:px-14">
        <Logo />
        <div className="flex flex-1 items-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-subtle">
          <Link href="/" className="hover:text-fg">← Volver al inicio</Link>
        </p>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-line bg-surface lg:flex lg:flex-col lg:justify-end lg:p-14">
        <Aurora intensity={0.7} />
        <Particles count={30} />
        <p className="absolute right-10 top-10 font-heading text-[11px] uppercase tracking-[0.3em] text-soft">{t("auth.tagline")}</p>
        <p className="relative font-display text-[clamp(3rem,6vw,6.5rem)] font-extrabold leading-[0.92] tracking-[-0.05em] text-fg">
          Discover<br />what <span className="gradient-text gradient-text-animate">moves</span><br />you.
        </p>
        <p className="relative mt-8 max-w-sm text-sm leading-relaxed text-soft">
          Lo que escuchas, ves y lees dice algo de ti. MOOD lo conecta para que descubras lo siguiente.
        </p>
      </aside>
    </div>
  );
}
