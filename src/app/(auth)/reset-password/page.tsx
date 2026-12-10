"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage, PasswordField } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useT } from "@/i18n/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    if (password.length < 8) return setError(t("validation.min8"));
    if (password !== f.get("confirm")) return setError(t("validation.mismatch"));
    const sb = getBrowserSupabase();
    if (!sb) return setError(t("auth.notConfigured"));
    setBusy(true);
    const { error: err } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message === "Auth session missing!" ? t("auth.errLink") : err.message);
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div>
      <p className="eyebrow mb-3">{t("account.newPassword")}</p>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">{t("auth.chooseNew")}</h1>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {error && <FormMessage>{error}</FormMessage>}
        <PasswordField id="password" label={t("auth.password")}  autoComplete="new-password" minLength={8} required />
        <PasswordField id="confirm" label={t("account.confirmPassword")}  autoComplete="new-password" minLength={8} required />
        <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {t("account.savePassword")}</Button>
      </form>
    </div>
  );
}
