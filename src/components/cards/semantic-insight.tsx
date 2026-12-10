"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ChevronDown, Ellipsis, Loader2 } from "lucide-react";
import { api } from "@/hooks/use-api";
import { useLibrary } from "@/components/providers/library-provider";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { itemHref, type Recommendation } from "@/types/content";

const FACETS = ["emo", "atm", "thm", "sty", "frm"] as const;
const ASPECTS = ["atmosphere", "feeling", "story", "aesthetic", "sound", "characters", "depth", "creativity"] as const;
type Action = "interested" | "not_for_me" | "known" | "more_like" | "different" | "explain" | "saved" | "aspects";

/** "sem.atm.dreamlike" label for a dimension id like "atm.dreamlike". */
export const dimLabel = (t: (k: string) => string, dim: string) => t(`sem.${dim}`);

export type KeyIdeasData = { families: string[]; styles: string[]; sound: string[]; feel: string[] };

/**
 * "Ideas clave" of a song: its genre family (what kind of music it is), the verified styles behind
 * it, how it sounds and how it feels. Only rendered when the analysis found a family.
 */
export function KeyIdeas({ ideas, detailed = false, className }: { ideas?: KeyIdeasData; detailed?: boolean; className?: string }) {
  const t = useT();
  if (!ideas || (!ideas.families.length && !ideas.styles.length)) return null;
  const family = ideas.families[0];
  return (
    <div className={cn("mt-2 text-[11.5px] leading-snug text-soft", className)}>
      <p>
        <span className="eyebrow mr-1 !text-[9px]">{t("sem.ui.keyIdeas")}</span>
        {family && <span className="font-semibold text-lavender">{ideas.families.slice(0, 2).map((f) => t(`sem.family.${f}.name`)).join(" / ")}</span>}
        {ideas.styles.length > 0 && <span>{family ? " · " : ""}{ideas.styles.slice(0, 3).join(", ")}</span>}
      </p>
      {detailed && family && <p className="mt-1 text-fg/90">{t(`sem.family.${family}.idea`)}</p>}
      {detailed && ideas.sound.length > 0 && (
        <p className="mt-1"><span className="text-fg">{t("sem.ui.sounds")}: </span>{ideas.sound.map((d) => dimLabel(t, d)).join(", ")}</p>
      )}
      {detailed && ideas.feel.length > 0 && (
        <p><span className="text-fg">{t("sem.ui.feels")}: </span>{ideas.feel.map((d) => dimLabel(t, d)).join(", ")}</p>
      )}
    </div>
  );
}

/** Emotional / atmospheric tags of a recommendation (verified-metadata analysis). */
export function SemanticTags({ rec, max = 4 }: { rec: Recommendation; max?: number }) {
  const t = useT();
  const tags = (rec.sem?.tags ?? []).filter((d) => d.startsWith("emo.") || d.startsWith("atm.")).slice(0, max);
  if (!tags.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1" aria-label={t("sem.ui.tagsLabel")}>
      {tags.map((d) => (
        <li key={d} className={cn("rounded-full border px-2 py-0.5 text-[10.5px]", rec.sem?.shared.includes(d) ? "border-violet/50 bg-violet/10 text-lavender" : "border-line text-soft")}>
          {dimLabel(t, d)}
        </li>
      ))}
    </ul>
  );
}

/**
 * "¿Por qué?" panel and feedback menu. The facet bars, shared / different dimensions and the
 * confidence all come from the engine's computed comparison (rec.sem), nothing is decorative.
 */
export function SemanticInsight({ rec, seedRef, onDismiss }: { rec: Recommendation; seedRef?: string; onDismiss?: () => void }) {
  const t = useT();
  const { requireAuth, toggleFavorite } = useLibrary();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [askAspects, setAskAspects] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const [busy, setBusy] = useState<Action | null>(null);
  const sem = rec.sem;
  if (!sem) return null;

  async function send(action: Action, extra: { liked?: string[]; disliked?: string[] } = {}) {
    if (action !== "explain" && !requireAuth()) return false;
    setBusy(action);
    try {
      await api("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ref: rec.item.ref,
          seed: seedRef,
          category: rec.item.category,
          title: rec.item.title,
          creators: rec.item.creators.slice(0, 12),
          action,
          vector: sem!.vector,
          score: Math.max(0, Math.min(1, rec.score)),
          ...extra,
        }),
      });
      return true;
    } catch (e) {
      // Explanations work without an account; only report failures of real feedback.
      if (action !== "explain") toast.error(t((e as Error).message === "not_configured" ? "sem.ui.unavailable" : "sem.ui.failed"));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function act(action: Action) {
    setMenu(false);
    if (action === "explain") {
      setOpen(true);
      void send("explain");
      return;
    }
    if (action === "aspects") {
      setAskAspects(true);
      return;
    }
    if (action === "saved") await toggleFavorite(rec.item);
    const ok = await send(action);
    if (!ok) return;
    toast(t(`sem.ui.done.${action}`));
    if (action === "not_for_me" || action === "known") onDismiss?.();
  }

  async function saveAspects() {
    if (!liked.length) return setAskAspects(false);
    const ok = await send("aspects", { liked });
    if (ok) {
      toast(t("sem.ui.done.aspects"));
      setAskAspects(false);
    }
  }

  const facetRows = [...FACETS, "genre"].filter((f) => typeof sem.facets[f] === "number" && (rec.item.category === "music" || (f !== "frm" && f !== "genre") || sem.facets[f]! > 0));

  return (
    <div className="mt-1.5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 text-[12px] text-soft underline-offset-4 hover:text-fg hover:underline">
          {t("sem.ui.why")} <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} />
        </button>
        <div className="relative">
          <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" aria-label={t("sem.ui.feedback")} className="inline-flex items-center rounded-full p-0.5 text-soft hover:bg-canvas hover:text-fg">
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Ellipsis className="size-3.5" />}
          </button>
          {menu && (
            <ul role="menu" className="absolute left-0 top-6 z-30 w-48 overflow-hidden rounded-xl border border-line bg-panel py-1 shadow-xl">
              {(["interested", "not_for_me", "known", "saved", "more_like", "different", "aspects", "explain"] as Action[]).map((a) => (
                <li key={a} role="none">
                  {a === "more_like" ? (
                    <Link role="menuitem" href={itemHref(rec.item)} onClick={() => void send("more_like")} className="block px-3 py-1.5 text-[12.5px] text-fg hover:bg-canvas">
                      {t(`sem.actions.${a}`)}
                    </Link>
                  ) : (
                    <button role="menuitem" type="button" onClick={() => void act(a)} className="block w-full px-3 py-1.5 text-left text-[12.5px] text-fg hover:bg-canvas">
                      {t(`sem.actions.${a}`)}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {askAspects && (
        <div className="mt-2 rounded-lg bg-canvas px-3 py-2">
          <p className="text-[12px] text-fg">{t("sem.ui.aspectsQuestion")}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {ASPECTS.map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={liked.includes(a)}
                onClick={() => setLiked((l) => (l.includes(a) ? l.filter((x) => x !== a) : [...l, a]))}
                className={cn("rounded-full border px-2 py-0.5 text-[11px]", liked.includes(a) ? "border-violet bg-violet/15 text-lavender" : "border-line text-soft hover:text-fg")}
              >
                {t(`sem.aspects.${a}`)}
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-3 text-[12px]">
            <button type="button" onClick={() => void saveAspects()} className="font-semibold text-lavender hover:underline">{t("sem.ui.save")}</button>
            <button type="button" onClick={() => setAskAspects(false)} className="text-soft hover:underline">{t("sem.ui.cancel")}</button>
          </div>
        </div>
      )}

      {open && (
        <div className="mt-2 space-y-2 rounded-lg bg-canvas px-3 py-2 text-[12px] text-soft">
          {sem.keyIdeas && <KeyIdeas ideas={sem.keyIdeas} detailed className="!mt-0" />}
          {sem.sharedFamilies && sem.sharedFamilies.length > 0 && (
            <p>
              <span className="text-fg">{t("sem.ui.sameFamily")}: </span>
              {sem.sharedFamilies.slice(0, 2).map((f) => t(`sem.family.${f}.name`)).join(" / ")}
            </p>
          )}
          <dl className="space-y-1">
            {facetRows.map((f) => (
              <div key={f} className="grid grid-cols-[6.5rem_1fr_2.2rem] items-center gap-2">
                <dt className="truncate">{t(`sem.facets.${f}`)}</dt>
                <dd className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                  <span className="block h-full rounded-full bg-violet" style={{ width: `${Math.round((sem.facets[f] ?? 0) * 100)}%` }} />
                </dd>
                <dd className="text-right tabular-nums">{Math.round((sem.facets[f] ?? 0) * 100)}%</dd>
              </div>
            ))}
          </dl>
          {sem.shared.length > 0 && (
            <p>
              <span className="text-fg">{t("sem.ui.shares")}: </span>
              {sem.shared.slice(0, 5).map((d) => dimLabel(t, d)).join(", ")}
            </p>
          )}
          {sem.differs.length > 0 && (
            <p>
              <span className="text-fg">{t("sem.ui.differs")}: </span>
              {sem.differs.slice(0, 3).map((d) => dimLabel(t, d)).join(", ")}
            </p>
          )}
          {sem.experiences.length > 0 && (
            <p>
              <span className="text-fg">{t("sem.ui.goodFor")}: </span>
              {sem.experiences.slice(0, 3).map((e) => t(`sem.exp.${e}`)).join(", ")}
            </p>
          )}
          {Object.keys(sem.evidence).length > 0 && (
            <p className="text-[11px]">
              <span className="text-fg">{t("sem.ui.evidence")}: </span>
              {[...new Set(Object.values(sem.evidence).flat())].slice(0, 5).join(" · ")}
            </p>
          )}
          <p className="text-[11px]">
            {t("sem.ui.confidence")}: <span className="text-fg">{t(`sem.level.${sem.level}`)}</span>
            {sem.crossCategory ? ` · ${t("sem.ui.crossCategory")}` : ""}
            {sem.sharedCreators.length ? ` · ${t("sem.ui.sameCreator")}` : ` · ${t("sem.ui.otherCreator")}`}
          </p>
        </div>
      )}
    </div>
  );
}
