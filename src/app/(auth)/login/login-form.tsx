"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Divider, Field, FormMessage, GoogleButton, PasswordField } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { credentialsSchema } from "@/lib/validation/schemas";
import { useT } from "@/i18n/client";

const ERRORS: Record<string, string> = { link: "auth.errLink", config: "auth.notConfigured", oauth: "auth.errOauth" };

export function LoginForm() {
  const router = useRouter();
  const t = useT();
  const params = useSearchParams();
  const next = params.get("next");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(ERRORS[params.get("error") ?? ""] ? t(ERRORS[params.get("error") ?? ""]) : null);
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
    if (!sb) return setMessage(t(ERRORS.config));
    setErrors({});
    setBusy(true);
    const { error } = await sb.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      setMessage(
        error.message === "Invalid login credentials"
          ? t("auth.badCredentials")
          : /not confirmed/i.test(error.message)
            ? t("auth.notVerified")
            : error.message,
      );
      return;
    }
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    router.refresh();
  }

  return (
    <div>
      <p className="eyebrow mb-3 !text-lavender">{t("auth.welcome")}</p>
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">{t("auth.login.title")}</h1>
      <p className="mt-2 text-sm text-soft">
        {t("auth.noAccount")} <Link href="/register" className="font-medium text-fg underline underline-offset-4">{t("auth.createHere")}</Link>
      </p>
      <div className="mt-8">
        <GoogleButton next={next} onError={setMessage} />
      </div>
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {message && <FormMessage>{message}</FormMessage>}
        <Field id="email" label={t("account.email")} type="email" autoComplete="email" required error={errors.email} />
        <PasswordField id="password" label={t("auth.password")} autoComplete="current-password" required error={errors.password} />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs text-soft hover:text-fg">{t("auth.forgot")}</Link>
        </div>
        <button type="submit" disabled={busy} className="bg-mood-gradient flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-on-tone transition hover:brightness-110 disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} {t("common.actions.signIn")}
        </button>
        <p className="text-center text-xs text-subtle">{t("auth.staySigned")}</p>
      </form>
    </div>
  );
}
