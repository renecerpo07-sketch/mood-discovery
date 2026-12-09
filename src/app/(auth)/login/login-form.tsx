"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Divider, Field, FormMessage, GoogleButton, PasswordField } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { credentialsSchema } from "@/lib/validation/schemas";

const ERRORS: Record<string, string> = {
  link: "El enlace no es válido o ha caducado. Solicita uno nuevo.",
  config: "La autenticación no está configurada en este despliegue.",
  oauth: "No se pudo completar el acceso con Google. Inténtalo de nuevo.",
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
      setMessage(
        error.message === "Invalid login credentials"
          ? "Correo o contraseña incorrectos."
          : /not confirmed/i.test(error.message)
            ? "Aún no has verificado tu correo. Revisa tu bandeja de entrada."
            : error.message,
      );
      return;
    }
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    router.refresh();
  }

  return (
    <div>
      <p className="eyebrow mb-3 !text-lavender">Te damos la bienvenida</p>
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">Inicia sesión</h1>
      <p className="mt-2 text-sm text-soft">
        ¿No tienes cuenta? <Link href="/register" className="font-medium text-fg underline underline-offset-4">Créala aquí</Link>
      </p>
      <div className="mt-8">
        <GoogleButton next={next} onError={setMessage} />
      </div>
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {message && <FormMessage>{message}</FormMessage>}
        <Field id="email" label="Correo electrónico" type="email" autoComplete="email" required error={errors.email} />
        <PasswordField id="password" label="Contraseña" autoComplete="current-password" required error={errors.password} />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs text-soft hover:text-fg">¿Olvidaste tu contraseña?</Link>
        </div>
        <button type="submit" disabled={busy} className="bg-mood-gradient flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-canvas transition hover:brightness-110 disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} Entrar
        </button>
        <p className="text-center text-xs text-subtle">Tu sesión se mantiene iniciada en este dispositivo hasta que cierres sesión.</p>
      </form>
    </div>
  );
}
