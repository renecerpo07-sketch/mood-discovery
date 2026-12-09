import Link from "next/link";
import { Logo } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <p className="font-heading text-[8rem] font-extrabold leading-none tracking-tighter text-sand">404</p>
      <h1 className="font-heading text-2xl font-bold">Esto no está en ningún catálogo.</h1>
      <p className="max-w-sm text-sm text-mocha">La página que buscas no existe o el contenido ya no está disponible en su proveedor.</p>
      <Button nativeButton={false} className="rounded-full" render={<Link href="/discover" />}>Volver a descubrir</Button>
    </div>
  );
}
