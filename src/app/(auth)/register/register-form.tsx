"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validation/schemas";

export function RegisterForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sb = getBrowserSupabase();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = registerSchema.safeParse({ display_name: form.get("display_name"), email: form.get("email"), password: form.get("password") });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    if (!sb) return setMessage("La autenticación no está configurada en este despliegue.");
    setErrors({});
    setBusy(true);
    const { data, error } = await sb.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.display_name },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    if (data.session) {
      router.push("/onboarding");
      router.refresh();
    } else {
      setSentTo(parsed.data.email);
    }
  }

  if (sentTo) {
    return (
      <div>
        <MailCheck className="mb-5 size-8 text-mocha" strokeWidth={1.4} />
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Revisa tu correo</h1>
        <p className="mt-3 text-sm leading-relaxed text-mocha">Te enviamos un enlace de confirmación a <span className="font-medium text-charcoal">{sentTo}</span>. Ábrelo para activar tu cuenta y empezar el onboarding.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow mb-3">Empieza tu universo</p>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">Crea tu cuenta</h1>
      <p className="mt-2 text-sm text-mocha">
        ¿Ya tienes una? <Link href="/login" className="font-medium text-charcoal underline underline-offset-4">Inicia sesión</Link>
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {message && <FormMessage>{message}</FormMessage>}
        <Field id="display_name" label="Nombre" autoComplete="given-name" maxLength={60} required error={errors.display_name} />
        <Field id="email" label="Correo electrónico" type="email" autoComplete="email" required error={errors.email} />
        <Field id="password" label="Contraseña (mín. 8 caracteres)" type="password" autoComplete="new-password" minLength={8} required error={errors.password} />
        <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Crear cuenta
        </Button>
        <p className="text-center text-xs text-taupe">Tus datos solo son visibles para ti.</p>
      </form>
    </div>
  );
}
