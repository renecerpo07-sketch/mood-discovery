"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { motion } from "motion/react";

export interface Datum { label: string; value: number }

/**
 * Single-series ranking (magnitude) → one hue, no legend; values are direct-labelled
 * and duplicated in a visually-hidden table for screen readers.
 */
import { useT } from "@/i18n/client";

export function RankingBars({ title, data, empty, unit }: { title: string; data: Datum[]; empty?: string; unit?: string }) {
  const t = useT();
  empty ??= t("charts.noData");
  unit ??= t("charts.points");
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="rounded-2xl border border-line bg-panel p-5">
      <figcaption className="mb-4 font-heading text-[15px] font-bold text-fg">{title}</figcaption>
      {data.length === 0 ? (
        <p className="text-sm text-subtle">{empty}</p>
      ) : (
        <>
          <ul className="space-y-2.5" aria-hidden="true">
            {data.map((d, i) => (
              <li key={d.label} className="group grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-[13px]" title={`${d.label}: ${d.value.toFixed(1)} ${unit}`}>
                <span className="truncate capitalize text-soft group-hover:text-fg">{d.label}</span>
                <span className="relative h-2 rounded-full bg-canvas">
                  <motion.span
                    className="absolute inset-y-0 left-0 rounded-full bg-soft group-hover:bg-fg"
                    initial={{ width: 0 }}
                    animate={{ width: `${(d.value / max) * 100}%` }}
                    transition={{ duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
                <span className="tabular-nums text-subtle">{d.value.toFixed(1)}</span>
              </li>
            ))}
          </ul>
          <table className="sr-only">
            <caption>{title}</caption>
            <tbody>
              {data.map((d) => (
                <tr key={d.label}><th scope="row">{d.label}</th><td>{d.value.toFixed(1)} {unit}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </figure>
  );
}

/** Decades distribution: one-hue column chart, recessive grid, hover tooltip. */
export function DecadesChart({ data }: { data: Datum[] }) {
  const t = useT();
  return (
    <figure className="rounded-2xl border border-line bg-panel p-5">
      <figcaption className="mb-4 font-heading text-[15px] font-bold text-fg">{t("charts.decades")}</figcaption>
      {data.length === 0 ? (
        <p className="text-sm text-subtle">{t("charts.decadesEmpty")}</p>
      ) : (
        <>
          <div className="h-56" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap={6}>
                <CartesianGrid vertical={false} stroke="var(--mood-panel)" />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--mood-line)" }} tick={{ fill: "var(--mood-soft)", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--mood-subtle)", fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "color-mix(in srgb, var(--tone) 12%, transparent)" }}
                  contentStyle={{ background: "var(--mood-surface)", border: "1px solid var(--mood-line)", borderRadius: 10, fontSize: 12, color: "var(--mood-fg)" }}
                  formatter={(v) => [Number(v).toFixed(1), t("charts.affinity")]}
                />
                <Bar dataKey="value" fill="var(--tone)" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table className="sr-only">
            <caption>{t("charts.byDecade")}</caption>
            <tbody>
              {data.map((d) => (
                <tr key={d.label}><th scope="row">{d.label}</th><td>{d.value.toFixed(1)}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </figure>
  );
}

/** Headline numbers: not a chart, a stat row. */
export function StatRow({ stats }: { stats: { label: string; value: number | string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-line bg-panel p-5">
          <dt className="eyebrow">{s.label}</dt>
          <dd className="mt-2 font-heading text-3xl font-extrabold tabular-nums text-fg">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
