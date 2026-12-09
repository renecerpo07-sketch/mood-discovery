"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { motion } from "motion/react";

export interface Datum { label: string; value: number }

/**
 * Single-series ranking (magnitude) → one hue, no legend; values are direct-labelled
 * and duplicated in a visually-hidden table for screen readers.
 */
export function RankingBars({ title, data, empty = "Sin datos todavía", unit = "puntos" }: { title: string; data: Datum[]; empty?: string; unit?: string }) {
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
  return (
    <figure className="rounded-2xl border border-line bg-panel p-5">
      <figcaption className="mb-4 font-heading text-[15px] font-bold text-fg">Épocas que más te atraen</figcaption>
      {data.length === 0 ? (
        <p className="text-sm text-subtle">Guarda o valora contenido para ver tus épocas.</p>
      ) : (
        <>
          <div className="h-56" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap={6}>
                <CartesianGrid vertical={false} stroke="#20202A" />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#30303D" }} tick={{ fill: "#A1A1B2", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#7E7D90", fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "rgba(167,139,250,0.12)" }}
                  contentStyle={{ background: "#20202A", border: "1px solid #30303D", borderRadius: 10, fontSize: 12, color: "#F8F7FC" }}
                  formatter={(v) => [Number(v).toFixed(1), "Afinidad"]}
                />
                <Bar dataKey="value" fill="#A78BFA" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table className="sr-only">
            <caption>Afinidad por década</caption>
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
