import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/brand/mood-mark";
import { AppFooter } from "@/components/navigation/sidebar";
import { getT } from "@/i18n/server";
import { LOCALE_TAG } from "@/i18n/config";

export const LEGAL_UPDATED = "2026-12-09";
export const REPO_ISSUES = "https://github.com/renecerpo07-sketch/mood-discovery/issues";

export const LEGAL_SECTIONS = {
  privacy: ["who", "data", "use", "providers", "storage", "rights", "retention", "children", "changes", "contact"],
  terms: ["accept", "service", "account", "use", "content", "third", "ai", "liability", "termination", "changes", "contact"],
} as const;

/** Shared layout for /privacy and /terms: every string comes from the `legal` dictionary. */
export async function LegalPage({ doc }: { doc: keyof typeof LEGAL_SECTIONS }) {
  const t = await getT();
  const updated = new Intl.DateTimeFormat(LOCALE_TAG[t.locale], { dateStyle: "long" }).format(new Date(`${LEGAL_UPDATED}T12:00:00Z`));
  const other = doc === "privacy" ? "terms" : "privacy";
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-[900px] items-center justify-between px-5 py-6 md:px-10">
        <Link href="/" className="group inline-flex text-[24px]" aria-label={t("common.a11y.home")}>
          <Wordmark />
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-soft hover:text-fg">
          <ArrowLeft className="size-4" /> {t("brand.back")}
        </Link>
      </header>
      <main className="mx-auto max-w-[900px] px-5 pb-24 md:px-10">
        <p className="eyebrow">{t("legal.eyebrow")}</p>
        <h1 className="mt-4 text-balance font-heading text-4xl font-extrabold tracking-[-0.04em] text-fg md:text-5xl">{t(`legal.${doc}.title`)}</h1>
        <p className="mt-3 text-sm text-subtle">{t("legal.updated", { date: updated })}</p>
        <p className="mt-8 text-lg leading-relaxed text-soft">{t(`legal.${doc}.intro`)}</p>
        <div className="mt-12 space-y-10">
          {LEGAL_SECTIONS[doc].map((s, i) => (
            <section key={s} className="border-t border-line pt-8">
              <h2 className="font-heading text-xl font-bold text-fg">
                {i + 1}. {t(`legal.${doc}.${s}.h`)}
              </h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-soft">{t(`legal.${doc}.${s}.p`)}</p>
              {s === "contact" && (
                <a href={REPO_ISSUES} target="_blank" rel="noreferrer" className="mt-3 inline-block text-violet underline underline-offset-2">
                  {t("legal.contactLink")}
                </a>
              )}
            </section>
          ))}
        </div>
        <p className="mt-14 border-t border-line pt-8 text-sm text-soft">
          <Link href={`/${other}`} className="underline underline-offset-2 hover:text-fg">{t(`legal.${other}.title`)}</Link>
        </p>
      </main>
      <AppFooter />
    </div>
  );
}
