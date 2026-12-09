"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { credentialsSchema } from "@/lib/validation/schemas";

const ERRORS: Record<string, string> = {
  link: "El enlace no es válido o ha caducado. Solicita uno nuevo.",
  config: "La autenticación no está configurada en este despliegue.",
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(ERRORS[params.get("error") ?? ""] ?? null);
  const [busy, setBusy] = useState(false);
  const sb = getBrowserSupabase();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = credentialsSchema.safeParse({ email: form.get("email"), password: form.get("password") });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    if (!sb) return setMessage(ERRORS.config);
    setErrors({});
    setBusy(true);
    const { error } = await sb.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      setMessage(error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos." : error.message);
      return;
    }
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    router.refresh();
  }

  return (
    <div>
      <p className="eyebrow mb-3">Bienvenida de nuevo</p>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">Inicia sesión</h1>
      <p className="mt-2 text-sm text-mocha">
        ¿No tienes cuenta? <Link href="/register" className="font-medium text-charcoal underline underline-offset-4">Créala aquí</Link>
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {message && <FormMessage>{message}</FormMessage>}
        <Field id="email" label="Correo electrónico" type="email" autoComplete="email" required error={errors.email} />
        <Field id="password" label="Contraseña" type="password" autoComplete="current-password" required error={errors.password} />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs text-mocha hover:text-charcoal">¿Olvidaste tu contraseña?</Link>
        </div>
        <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Entrar
        </Button>
      </form>
    </div>
  );
}
