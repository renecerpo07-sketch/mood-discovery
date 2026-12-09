import Link from "next/link";
import { Logo } from "@/components/layout/primitives";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 md:px-14">
        <Logo />
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-taupe">
          <Link href="/" className="hover:text-charcoal">← Volver al inicio</Link>
        </p>
      </div>
      <aside className="relative hidden overflow-hidden bg-charcoal lg:flex lg:flex-col lg:justify-end lg:p-14">
        <p className="absolute right-10 top-10 font-heading text-[11px] uppercase tracking-[0.3em] text-taupe">Music · Film · Series · Books</p>
        <p className="font-heading text-[clamp(3rem,6vw,6.5rem)] font-extrabold leading-[0.92] tracking-[-0.05em] text-ivory">
          Find what<br />feels like<br /><span className="text-taupe">you.</span>
        </p>
        <p className="mt-8 max-w-sm text-sm leading-relaxed text-sand">
          Lo que escuchas, ves y lees dice algo de ti. MOOD lo conecta para que descubras lo siguiente.
        </p>
      </aside>
    </div>
  );
}
