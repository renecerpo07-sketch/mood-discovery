"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== f.get("confirm")) return setError("Las contraseñas no coinciden.");
    const sb = getBrowserSupabase();
    if (!sb) return setError("La autenticación no está configurada.");
    setBusy(true);
    const { error: err } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message === "Auth session missing!" ? "El enlace caducó. Solicita uno nuevo." : err.message);
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div>
      <p className="eyebrow mb-3">Nueva contraseña</p>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">Elige una contraseña nueva</h1>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {error && <FormMessage>{error}</FormMessage>}
        <Field id="password" label="Contraseña" type="password" autoComplete="new-password" minLength={8} required />
        <Field id="confirm" label="Repite la contraseña" type="password" autoComplete="new-password" minLength={8} required />
        <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Guardar contraseña</Button>
      </form>
    </div>
  );
}
