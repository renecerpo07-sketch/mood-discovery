"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useT } from "@/i18n/client";

export function Field({ id, label, error, ...props }: React.ComponentProps<"input"> & { id: string; label: string; error?: string }) {
  const t = useT();
  if (error && t.has(error)) error = t(error);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className="h-11 rounded-xl bg-panel" {...props} />
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** Password input with a visibility toggle. */
export function PasswordField({ id, label, error, ...props }: React.ComponentProps<"input"> & { id: string; label: string; error?: string }) {
  const t = useT();
  if (error && t.has(error)) error = t(error);
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 rounded-xl bg-panel pr-11"
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
          aria-pressed={show}
          className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-soft transition hover:bg-veil-5 hover:text-fg"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function FormMessage({ tone = "error", children }: { tone?: "error" | "info"; children: React.ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={tone === "error" ? "rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" : "rounded-xl bg-violet/10 px-3 py-2 text-sm text-fg"}>
      {children}
    </p>
  );
}

/**
 * Real Supabase Google OAuth. If the Google provider is not enabled in the Supabase project,
 * Supabase answers with an error and we say exactly that instead of pretending.
 */
export function GoogleButton({ next, onError }: { next?: string | null; onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const t = useT();
  async function go() {
    const sb = getBrowserSupabase();
    if (!sb) return onError(t("auth.notConfigured"));
    setBusy(true);
    const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(dest)}`, queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setBusy(false);
      onError(/not enabled|unsupported provider/i.test(error.message) ? t("auth.googleOff") : error.message);
    }
  }
  return (
    <button
      type="button"
      onClick={go}
      disabled={busy}
      data-cursor="button"
      className="flex h-11 w-full items-center justify-center gap-3 rounded-full border border-line bg-panel text-sm font-semibold text-fg transition hover:border-veil-20 hover:bg-veil-5 disabled:opacity-60"
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <GoogleMark />}
      {t("auth.google")}
    </button>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function Divider() {
  const t = useT();
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-subtle">
      <span className="h-px flex-1 bg-line" /> {t("auth.orEmail")} <span className="h-px flex-1 bg-line" />
    </div>
  );
}
