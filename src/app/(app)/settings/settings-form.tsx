"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { ConnectedAccounts, DeleteAccount, EmailChange, PasswordChange, ProfileEditor, Section, SignOutButton } from "./account-sections";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Chip, GridSkeleton } from "@/components/layout/primitives";
import { ConfirmDialog } from "@/components/modals/collection-form";
import { useLibrary } from "@/components/providers/library-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import * as repo from "@/lib/database/repo";

export const AI_KEY_STORAGE = "mood.ai.key";

const LANGS = [
  { v: "es", l: "Español" }, { v: "en", l: "Inglés" }, { v: "fr", l: "Francés" }, { v: "it", l: "Italiano" },
  { v: "pt", l: "Portugués" }, { v: "de", l: "Alemán" }, { v: "ja", l: "Japonés" }, { v: "ko", l: "Coreano" },
];

export function SettingsForm() {
  const { ready, user } = useLibrary();
  const sb = getBrowserSupabase();
  const [profile, setProfile] = useState<repo.ProfileRow | null>(null);
  const [settings, setSettings] = useState<repo.DiscoverySettingsRow>({ content_languages: ["es"], region: "ES", serendipity: 0.15, hide_disliked: true, save_search_history: true });
  const [aiKey, setAiKey] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(AI_KEY_STORAGE) ?? ""));
  const [loaded, setLoaded] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!sb || !user) return;
    Promise.all([repo.getProfile(sb), repo.getDiscoverySettings(sb)])
      .then(([p, s]) => {
        setProfile(p);
        if (s) setSettings({ ...s, serendipity: Number(s.serendipity) });
      })
      .catch((e) => toast.error("No se pudieron cargar tus ajustes", { description: e.message }))
      .finally(() => setLoaded(true));
  }, [sb, user]);

  if (!ready || (user && !loaded)) return <GridSkeleton count={3} />;
  if (!user || !sb) return <p className="text-sm text-soft">Inicia sesión para editar tus ajustes.</p>;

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

  return (
    <div className="max-w-4xl">
      <Section title="Perfil" text="Así te ven en MOOD: foto, nombre y nombre de usuario.">
        <ProfileEditor sb={sb} user={user} profile={profile} onSaved={() => repo.getProfile(sb).then(setProfile).catch(() => {})} />
      </Section>

      <Section title="Cuenta" text="Correo de acceso y contraseña.">
        <EmailChange sb={sb} user={user} />
        <PasswordChange sb={sb} user={user} />
      </Section>

      <Section title="Cuentas conectadas" text="Métodos con los que puedes iniciar sesión.">
        <ConnectedAccounts sb={sb} user={user} />
      </Section>

      <Section title="Descubrimiento" text="Cómo debe comportarse el motor de recomendaciones.">
        <div>
          <p className="mb-2 text-sm font-medium text-fg">Idiomas de contenido</p>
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
            className="w-full max-w-sm accent-violet"
          />
          <p className="mt-1 text-xs text-subtle">Más alto = más «descubrimientos inesperados» en Surprise Me.</p>
        </div>
        <label className="flex items-center gap-3 text-sm text-fg">
          <input type="checkbox" className="size-4 accent-violet" checked={settings.hide_disliked} onChange={(e) => saveSettings({ hide_disliked: e.target.checked })} />
          Ocultar lo que marqué como «No es para mí»
        </label>
        <label className="flex items-center gap-3 text-sm text-fg">
          <input type="checkbox" className="size-4 accent-violet" checked={settings.save_search_history} onChange={(e) => saveSettings({ save_search_history: e.target.checked })} />
          Guardar mi historial de búsquedas
        </label>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" className="rounded-full bg-panel" nativeButton={false} render={<Link href="/onboarding" />}>
            <RotateCcw /> Repetir onboarding
          </Button>
          <Button variant="outline" className="rounded-full bg-panel" onClick={() => setConfirmClear(true)}>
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

      <Section title="Sesión y cuenta" text="Cerrar sesión en este dispositivo o eliminar tu cuenta y todos tus datos.">
        <div className="flex flex-wrap gap-3">
          <SignOutButton />
          <DeleteAccount sb={sb} />
        </div>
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
