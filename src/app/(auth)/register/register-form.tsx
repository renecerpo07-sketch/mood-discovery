"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { Divider, Field, FormMessage, GoogleButton, PasswordField } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validation/schemas";
import { cn } from "@/lib/utils";

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^a-zA-Z0-9]/.test(p)) s++;
  return Math.min(4, s);
}
const STRENGTH = ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"];

export function RegisterForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState("");
  const sb = getBrowserSupabase();
  const level = strength(pw);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = registerSchema.safeParse({
      display_name: form.get("display_name"),
      email: form.get("email"),
      password: form.get("password"),
      confirm: form.get("confirm"),
    });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    if (!sb) return setMessage("La autenticación no está configurada en este despliegue.");
    setErrors({});
    setMessage(null);
    setBusy(true);
    const { data, error } = await sb.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.display_name, full_name: parsed.data.display_name },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    setBusy(false);
    if (error) {
      return setMessage(/already registered|already exists/i.test(error.message) ? "Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña." : error.message);
    }
    // With email confirmation on, Supabase hides existing accounts by returning a user with no identities.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      return setErrors({ email: "Ya existe una cuenta con este correo." });
    }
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
        <MailCheck className="mb-5 size-9 text-lavender" strokeWidth={1.4} />
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">Revisa tu correo</h1>
        <p className="mt-3 text-sm leading-relaxed text-soft">
          Te enviamos un enlace de verificación a <span className="font-medium text-fg">{sentTo}</span>. Ábrelo para activar tu cuenta y empezar el onboarding.
        </p>
        <p className="mt-6 text-xs text-subtle">¿No llega? Revisa spam o <button type="button" className="text-lavender underline-offset-4 hover:underline" onClick={() => setSentTo(null)}>vuelve a intentarlo</button>.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow mb-3 !text-lavender">Empieza tu universo</p>
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">Crea tu cuenta</h1>
      <p className="mt-2 text-sm text-soft">
        ¿Ya tienes una? <Link href="/login" className="font-medium text-fg underline underline-offset-4">Inicia sesión</Link>
      </p>
      <div className="mt-8">
        <GoogleButton next="/onboarding" onError={setMessage} />
      </div>
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {message && <FormMessage>{message}</FormMessage>}
        <Field id="display_name" label="Nombre completo" autoComplete="name" maxLength={60} required error={errors.display_name} />
        <Field id="email" label="Correo electrónico" type="email" autoComplete="email" required error={errors.email} />
        <div>
          <PasswordField id="password" label="Contraseña" autoComplete="new-password" minLength={8} required error={errors.password} value={pw} onChange={(e) => setPw(e.target.value)} />
          {pw && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i < level ? (level >= 3 ? "bg-violet" : "bg-pink") : "bg-line")} />
                ))}
              </div>
              <p className="mt-1 text-xs text-subtle">Seguridad: {STRENGTH[level]} · mínimo 8 caracteres con letras y números</p>
            </div>
          )}
        </div>
        <PasswordField id="confirm" label="Confirmar contraseña" autoComplete="new-password" required error={errors.confirm} />
        <button type="submit" disabled={busy} className="bg-mood-gradient flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-canvas transition hover:brightness-110 disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} Crear cuenta
        </button>
        <p className="text-center text-xs text-subtle">Te enviaremos un correo para verificar tu dirección. Tus datos solo son visibles para ti.</p>
      </form>
    </div>
  );
}
