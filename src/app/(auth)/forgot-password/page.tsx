"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = z.string().trim().email().safeParse(new FormData(e.currentTarget).get("email"));
    if (!email.success) return setError("Escribe un correo válido.");
    const sb = getBrowserSupabase();
    if (!sb) return setError("La autenticación no está configurada en este despliegue.");
    setBusy(true);
    const { error: err } = await sb.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` });
    setBusy(false);
    if (err) return setError(err.message);
    setSent(true);
  }

  return (
    <div>
      <p className="eyebrow mb-3">Recuperar acceso</p>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">¿Olvidaste tu contraseña?</h1>
      {sent ? (
        <p className="mt-4 text-sm leading-relaxed text-mocha">Si existe una cuenta con ese correo, recibirás un enlace para crear una nueva contraseña.</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          {error && <FormMessage>{error}</FormMessage>}
          <Field id="email" label="Correo electrónico" type="email" autoComplete="email" required />
          <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Enviar enlace</Button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link href="/login" className="text-mocha hover:text-charcoal">← Volver a iniciar sesión</Link></p>
    </div>
  );
}
