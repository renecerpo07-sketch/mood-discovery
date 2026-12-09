"use client";

/* eslint-disable @next/next/no-img-element -- user-uploaded avatar from Supabase Storage */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { User, UserIdentity } from "@supabase/supabase-js";
import { Camera, KeyRound, Link2, Loader2, LogOut, Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PasswordField } from "@/components/layout/auth-form";
import { getBrowserSupabase } from "@/lib/supabase/client";
import * as repo from "@/lib/database/repo";
import { passwordChangeSchema, profileSchema } from "@/lib/validation/schemas";

type SB = NonNullable<ReturnType<typeof getBrowserSupabase>>;

export function Section({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-10 first:pt-0 md:grid-cols-[280px_1fr]">
      <div>
        <h2 className="font-heading text-lg font-bold text-fg">{title}</h2>
        {text && <p className="mt-1 text-sm text-soft">{text}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "M";
}

export function ProfileEditor({ sb, user, profile, onSaved }: { sb: SB; user: User; profile: repo.ProfileRow | null; onSaved: () => void }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile?.display_name ?? (user.user_metadata?.full_name as string) ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [avatar, setAvatar] = useState<string | null>(profile?.avatar_url ?? (user.user_metadata?.avatar_url as string) ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function upload(f: File) {
    setUploading(true);
    try {
      setAvatar(await repo.uploadAvatar(sb, f));
      toast.success("Foto de perfil actualizada");
      router.refresh();
    } catch (e) {
      toast.error("No se pudo subir la imagen", { description: (e as Error).message });
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ display_name: name, username, bio });
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
    setErrors({});
    setSaving(true);
    try {
      const uname = parsed.data.username || null;
      if (uname && uname !== profile?.username && !(await repo.isUsernameAvailable(sb, uname))) {
        setErrors({ username: "Ese nombre de usuario ya está en uso." });
        return;
      }
      await repo.upsertProfile(sb, { display_name: parsed.data.display_name, username: uname, bio: parsed.data.bio || null });
      await sb.auth.updateUser({ data: { display_name: parsed.data.display_name, full_name: parsed.data.display_name } });
      toast.success("Perfil guardado");
      onSaved();
      router.refresh();
    } catch (err) {
      const msg = (err as Error).message;
      if (/duplicate key|profiles_username/i.test(msg)) setErrors({ username: "Ese nombre de usuario ya está en uso." });
      else toast.error("No se pudo guardar", { description: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="flex items-center gap-5">
        <button type="button" onClick={() => file.current?.click()} className="group relative size-20 shrink-0 overflow-hidden rounded-full border border-line bg-panel" aria-label="Cambiar foto de perfil">
          {avatar ? (
            <img src={avatar} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="bg-mood-gradient grid size-full place-items-center font-heading text-xl font-bold text-canvas">{initials(name)}</span>
          )}
          <span className="absolute inset-0 grid place-items-center bg-canvas/60 opacity-0 transition group-hover:opacity-100">
            {uploading ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
          </span>
        </button>
        <div className="text-sm text-soft">
          <p className="font-medium text-fg">Foto de perfil</p>
          <p>PNG, JPG, WebP o GIF · máx. 2 MB</p>
        </div>
        <input
          ref={file}
          type="file"
          accept={repo.AVATAR_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-invalid={Boolean(errors.display_name)} />
          {errors.display_name && <p className="text-xs text-destructive">{errors.display_name}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="username">Nombre de usuario</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-subtle">@</span>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={24} className="pl-7" aria-invalid={Boolean(errors.username)} />
          </div>
          {errors.username && <p className="text-xs text-destructive">{errors.username}</p>}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="bio">Sobre ti</Label>
        <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="Lo que te gusta, en una línea." />
      </div>
      <Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />} Guardar perfil</Button>
    </form>
  );
}

export function EmailChange({ sb, user }: { sb: SB; user: User }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error("Escribe un correo válido");
    setBusy(true);
    const { error } = await sb.auth.updateUser({ email }, { emailRedirectTo: `${window.location.origin}/auth/callback?next=/settings` });
    setBusy(false);
    if (error) toast.error("No se pudo cambiar el correo", { description: error.message });
    else {
      toast.success("Revisa tu correo", { description: "Confirma el cambio desde el enlace que te enviamos (y, según la configuración, también desde tu correo actual)." });
      setEmail("");
    }
  }
  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor="new-email">Correo electrónico</Label>
      <p className="text-xs text-subtle">Actual: {user.email}{user.new_email ? ` · pendiente de confirmar: ${user.new_email}` : ""}</p>
      <div className="flex max-w-md gap-2">
        <Input id="new-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nuevo@correo.com" />
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Mail />} Cambiar</Button>
      </div>
    </form>
  );
}

export function PasswordChange({ sb, user }: { sb: SB; user: User }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const hasPassword = user.identities?.some((i) => i.provider === "email") ?? true;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const parsed = passwordChangeSchema.safeParse({ password: f.get("new-password"), confirm: f.get("confirm-password") });
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
    setErrors({});
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (error) toast.error("No se pudo cambiar la contraseña", { description: /reauthentication/i.test(error.message) ? "Por seguridad, vuelve a iniciar sesión e inténtalo de nuevo." : error.message });
    else {
      form.reset();
      toast.success(hasPassword ? "Contraseña actualizada" : "Contraseña creada: ya puedes entrar también con tu correo");
    }
  }
  return (
    <form onSubmit={submit} className="max-w-md space-y-3">
      <p className="text-sm font-medium text-fg">{hasPassword ? "Cambiar contraseña" : "Crear una contraseña"}</p>
      <PasswordField id="new-password" label="Nueva contraseña" autoComplete="new-password" error={errors.password} />
      <PasswordField id="confirm-password" label="Confirmar contraseña" autoComplete="new-password" error={errors.confirm} />
      <Button type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <KeyRound />} Guardar contraseña</Button>
    </form>
  );
}

const PROVIDER_LABEL: Record<string, string> = { email: "Correo y contraseña", google: "Google" };

export function ConnectedAccounts({ sb, user }: { sb: SB; user: User }) {
  const identities: UserIdentity[] = user.identities ?? [];
  const hasGoogle = identities.some((i) => i.provider === "google");
  const [busy, setBusy] = useState(false);
  async function link() {
    setBusy(true);
    const { error } = await sb.auth.linkIdentity({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=/settings` } });
    if (error) {
      setBusy(false);
      toast.error("No se pudo conectar Google", {
        description: /manual linking|not enabled|unsupported/i.test(error.message)
          ? "Activa Google en Supabase (Authentication → Providers) y la vinculación manual de identidades (Authentication → Settings)."
          : error.message,
      });
    }
  }
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {identities.map((i) => (
          <li key={i.identity_id ?? i.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="font-medium text-fg">{PROVIDER_LABEL[i.provider] ?? i.provider}</span>
            <span className="truncate text-subtle">{(i.identity_data?.email as string | undefined) ?? user.email}</span>
          </li>
        ))}
        {!identities.length && <li className="px-4 py-3 text-sm text-soft">Sin proveedores conectados.</li>}
      </ul>
      {!hasGoogle && (
        <Button variant="outline" className="rounded-full bg-panel" onClick={link} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Link2 />} Conectar Google
        </Button>
      )}
    </div>
  );
}

export function SignOutButton() {
  return (
    <form action="/auth/signout" method="post">
      <Button type="submit" variant="outline" className="rounded-full bg-panel"><LogOut /> Cerrar sesión</Button>
    </form>
  );
}

export function DeleteAccount({ sb }: { sb: SB }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      await repo.deleteMyAccount(sb);
      await sb.auth.signOut();
      toast.success("Tu cuenta y todos tus datos se han eliminado");
      router.push("/");
      router.refresh();
    } catch (e) {
      toast.error("No se pudo eliminar la cuenta", { description: (e as Error).message });
      setBusy(false);
    }
  }
  return (
    <>
      <Button variant="destructive" className="rounded-full" onClick={() => setOpen(true)}><Trash2 /> Eliminar mi cuenta</Button>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setText(""); }}>
        <DialogContent className="bg-panel sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">¿Eliminar tu cuenta para siempre?</DialogTitle>
            <DialogDescription>
              Se borrarán tu perfil, favoritos, colecciones, valoraciones e historial. Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-delete">Escribe <span className="font-mono font-semibold text-fg">ELIMINAR</span> para confirmar</Label>
            <Input id="confirm-delete" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button variant="destructive" disabled={text !== "ELIMINAR" || busy} onClick={confirm}>
              {busy && <Loader2 className="animate-spin" />} Eliminar definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
