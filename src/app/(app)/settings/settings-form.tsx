"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyRound, LogOut, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Chip, GridSkeleton } from "@/components/layout/primitives";
import { ConfirmDialog } from "@/components/modals/collection-form";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import * as repo from "@/lib/database/repo";
import { profileSchema } from "@/lib/validation/schemas";

export const AI_KEY_STORAGE = "mood.ai.key";

const LANGS = [
  { v: "es", l: "Español" }, { v: "en", l: "Inglés" }, { v: "fr", l: "Francés" }, { v: "it", l: "Italiano" },
  { v: "pt", l: "Portugués" }, { v: "de", l: "Alemán" }, { v: "ja", l: "Japonés" }, { v: "ko", l: "Coreano" },
];

function Section({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-sand py-10 first:pt-0 md:grid-cols-[280px_1fr]">
      <div>
        <h2 className="font-heading text-lg font-bold text-charcoal">{title}</h2>
        {text && <p className="mt-1 text-sm text-mocha">{text}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function SettingsForm() {
  const { ready, user } = useLibrary();
  const sb = getBrowserSupabase();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [settings, setSettings] = useState<repo.DiscoverySettingsRow>({ content_languages: ["es"], region: "ES", serendipity: 0.15, hide_disliked: true, save_search_history: true });
  const [aiKey, setAiKey] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(AI_KEY_STORAGE) ?? ""));
  const [password, setPassword] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!sb || !user) return;
    Promise.all([repo.getProfile(sb), repo.getDiscoverySettings(sb)])
      .then(([p, s]) => {
        setName(p?.display_name ?? "");
        setBio(p?.bio ?? "");
        if (s) setSettings({ ...s, serendipity: Number(s.serendipity) });
      })
      .catch((e) => toast.error("No se pudieron cargar tus ajustes", { description: e.message }))
      .finally(() => setLoaded(true));
  }, [sb, user]);

  if (!ready || (user && !loaded)) return <GridSkeleton count={3} />;
  if (!user || !sb) return <p className="text-sm text-mocha">Inicia sesión para editar tus ajustes.</p>;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ display_name: name, bio });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    try {
      await repo.upsertProfile(sb!, { display_name: parsed.data.display_name, bio: parsed.data.bio || null });
      await sb!.auth.updateUser({ data: { display_name: parsed.data.display_name } });
      toast.success("Perfil guardado");
    } catch (err) {
      toast.error("No se pudo guardar", { description: (err as Error).message });
    }
  }

  async function saveSettings(patch: Partial<repo.DiscoverySettingsRow>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      await repo.saveDiscoverySettings(sb!, patch);
      toast.success("Preferencias guardadas");
    } catch (err) {
      toast.error("No se pudo guardar", { description: (err as Error).message });
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return toast.error("La contraseña debe tener al menos 8 caracteres");
    const { error } = await sb!.auth.updateUser({ password });
    if (error) toast.error("No se pudo cambiar", { description: error.message });
    else {
      setPassword("");
      toast.success("Contraseña actualizada");
    }
  }

  return (
    <div className="max-w-4xl">
      <Section title="Perfil" text="Tu nombre aparece en el saludo del dashboard.">
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bio">Sobre ti</Label>
            <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="Lo que te gusta, en una línea." />
          </div>
          <p className="text-xs text-taupe">Correo: {user.email}</p>
          <Button type="submit">Guardar perfil</Button>
        </form>
      </Section>

      <Section title="Descubrimiento" text="Cómo debe comportarse el motor de recomendaciones.">
        <div>
          <p className="mb-2 text-sm font-medium text-charcoal">Idiomas de contenido</p>
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l) => {
              const on = settings.content_languages.includes(l.v);
              return (
                <Chip key={l.v} active={on} onClick={() => saveSettings({ content_languages: on ? settings.content_languages.filter((x) => x !== l.v) : [...settings.content_languages, l.v] })}>
                  {l.l}
                </Chip>
              );
            })}
          </div>
        </div>
        <div>
          <Label htmlFor="serendipity" className="mb-2 block">Nivel de sorpresa: {Math.round(settings.serendipity * 200)}%</Label>
          <input
            id="serendipity"
            type="range"
            min={0}
            max={0.5}
            step={0.05}
            value={settings.serendipity}
            onChange={(e) => setSettings({ ...settings, serendipity: Number(e.target.value) })}
            onPointerUp={() => saveSettings({ serendipity: settings.serendipity })}
            onKeyUp={() => saveSettings({ serendipity: settings.serendipity })}
            className="w-full max-w-sm accent-charcoal"
          />
          <p className="mt-1 text-xs text-taupe">Más alto = más «descubrimientos inesperados» en Surprise Me.</p>
        </div>
        <label className="flex items-center gap-3 text-sm text-charcoal">
          <input type="checkbox" className="size-4 accent-charcoal" checked={settings.hide_disliked} onChange={(e) => saveSettings({ hide_disliked: e.target.checked })} />
          Ocultar lo que marqué como «No es para mí»
        </label>
        <label className="flex items-center gap-3 text-sm text-charcoal">
          <input type="checkbox" className="size-4 accent-charcoal" checked={settings.save_search_history} onChange={(e) => saveSettings({ save_search_history: e.target.checked })} />
          Guardar mi historial de búsquedas
        </label>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" className="rounded-full bg-paper" nativeButton={false} render={<Link href="/onboarding" />}>
            <RotateCcw /> Repetir onboarding
          </Button>
          <Button variant="outline" className="rounded-full bg-paper" onClick={() => setConfirmClear(true)}>
            <Trash2 /> Borrar historial de búsquedas
          </Button>
        </div>
      </Section>

      <Section title="IA opcional" text="MOOD funciona sin IA: el motor usa reglas y metadatos. Si quieres explicaciones redactadas por un modelo, añade tu propia clave de Anthropic. Se guarda solo en este navegador.">
        <div className="flex max-w-md gap-2">
          <Input type="password" autoComplete="off" value={aiKey} onChange={(e) => setAiKey(e.target.value)} placeholder="sk-ant-…" aria-label="Clave de API" />
          <Button
            onClick={() => {
              if (aiKey.trim()) localStorage.setItem(AI_KEY_STORAGE, aiKey.trim());
              else localStorage.removeItem(AI_KEY_STORAGE);
              toast.success(aiKey.trim() ? "Clave guardada en este navegador" : "Clave eliminada");
            }}
          >
            Guardar
          </Button>
        </div>
      </Section>

      <Section title="Seguridad">
        <form onSubmit={changePassword} className="flex max-w-md gap-2">
          <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nueva contraseña" minLength={8} aria-label="Nueva contraseña" />
          <Button type="submit"><KeyRound /> Cambiar</Button>
        </form>
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" className="rounded-full bg-paper"><LogOut /> Cerrar sesión</Button>
        </form>
      </Section>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="¿Borrar historial de búsquedas?"
        text="Se eliminarán todas tus búsquedas guardadas. No se puede deshacer."
        confirm="Borrar"
        onConfirm={async () => {
          try {
            await repo.clearSearches(sb);
            toast("Historial borrado");
          } catch (e) {
            toast.error("No se pudo borrar", { description: (e as Error).message });
          }
        }}
      />
    </div>
  );
}
