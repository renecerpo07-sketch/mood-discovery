"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useT } from "@/i18n/client";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = z.string().trim().email().safeParse(new FormData(e.currentTarget).get("email"));
    if (!email.success) return setError(t("validation.email"));
    const sb = getBrowserSupabase();
    if (!sb) return setError(t("auth.notConfigured"));
    setBusy(true);
    const { error: err } = await sb.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` });
    setBusy(false);
    if (err) return setError(err.message);
    setSent(true);
  }

  return (
    <div>
      <p className="eyebrow mb-3">{t("auth.recover")}</p>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">{t("auth.forgot")}</h1>
      {sent ? (
        <p className="mt-4 text-sm leading-relaxed text-soft">{t("auth.recoverSent")}</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          {error && <FormMessage>{error}</FormMessage>}
          <Field id="email" label={t("account.email")} type="email" autoComplete="email" required />
          <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {t("auth.sendLink")}</Button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link href="/login" className="text-soft hover:text-fg">← {t("auth.backToLogin")}</Link></p>
    </div>
  );
}
