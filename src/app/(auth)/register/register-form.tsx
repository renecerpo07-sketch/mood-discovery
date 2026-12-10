"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { Divider, Field, FormMessage, GoogleButton, PasswordField } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validation/schemas";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^a-zA-Z0-9]/.test(p)) s++;
  return Math.min(4, s);
}
const STRENGTH = ["s0", "s1", "s2", "s3", "s4"];

export function RegisterForm() {
  const router = useRouter();
  const t = useT();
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
    if (!sb) return setMessage(t("auth.notConfigured"));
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
      return setMessage(/already registered|already exists/i.test(error.message) ? t("auth.exists") : error.message);
    }
    // With email confirmation on, Supabase hides existing accounts by returning a user with no identities.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      return setErrors({ email: t("auth.existsShort") });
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
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">{t("account.checkEmail")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-soft">
          {t("auth.sentTo")} <span className="font-medium text-fg">{sentTo}</span>. {t("auth.sentText")}
        </p>
        <p className="mt-6 text-xs text-subtle">{t("auth.notArrived")} <button type="button" className="text-lavender underline-offset-4 hover:underline" onClick={() => setSentTo(null)}>{t("auth.tryAgain")}</button></p>
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow mb-3 !text-lavender">{t("auth.start")}</p>
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">{t("auth.createTitle")}</h1>
      <p className="mt-2 text-sm text-soft">
        {t("auth.haveOne")} <Link href="/login" className="font-medium text-fg underline underline-offset-4">{t("auth.login.title")}</Link>
      </p>
      <div className="mt-8">
        <GoogleButton next="/onboarding" onError={setMessage} />
      </div>
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {message && <FormMessage>{message}</FormMessage>}
        <Field id="display_name" label={t("auth.fullName")} autoComplete="name" maxLength={60} required error={errors.display_name} />
        <Field id="email" label={t("account.email")} type="email" autoComplete="email" required error={errors.email} />
        <div>
          <PasswordField id="password" label={t("auth.password")} autoComplete="new-password" minLength={8} required error={errors.password} value={pw} onChange={(e) => setPw(e.target.value)} />
          {pw && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i < level ? (level >= 3 ? "bg-violet" : "bg-pink") : "bg-line")} />
                ))}
              </div>
              <p className="mt-1 text-xs text-subtle">{t("auth.strength", { level: t(`auth.${STRENGTH[level]}`) })}</p>
            </div>
          )}
        </div>
        <PasswordField id="confirm" label={t("account.confirmPassword")} autoComplete="new-password" required error={errors.confirm} />
        <button type="submit" disabled={busy} className="bg-mood-gradient flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-on-tone transition hover:brightness-110 disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} {t("common.actions.signUp")}
        </button>
        <p className="text-center text-xs text-subtle">{t("auth.verifyNote")}</p>
      </form>
    </div>
  );
}
