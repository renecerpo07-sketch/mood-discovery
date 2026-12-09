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
    <figure className="rounded-2xl border border-sand bg-paper p-5">
      <figcaption className="mb-4 font-heading text-[15px] font-bold text-charcoal">{title}</figcaption>
      {data.length === 0 ? (
        <p className="text-sm text-taupe">{empty}</p>
      ) : (
        <>
          <ul className="space-y-2.5" aria-hidden="true">
            {data.map((d, i) => (
              <li key={d.label} className="group grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-[13px]" title={`${d.label}: ${d.value.toFixed(1)} ${unit}`}>
                <span className="truncate capitalize text-mocha group-hover:text-charcoal">{d.label}</span>
                <span className="relative h-2 rounded-full bg-ivory">
                  <motion.span
                    className="absolute inset-y-0 left-0 rounded-full bg-mocha group-hover:bg-charcoal"
                    initial={{ width: 0 }}
                    animate={{ width: `${(d.value / max) * 100}%` }}
                    transition={{ duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
                <span className="tabular-nums text-taupe">{d.value.toFixed(1)}</span>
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
    <figure className="rounded-2xl border border-sand bg-paper p-5">
      <figcaption className="mb-4 font-heading text-[15px] font-bold text-charcoal">Épocas que más te atraen</figcaption>
      {data.length === 0 ? (
        <p className="text-sm text-taupe">Guarda o valora contenido para ver tus épocas.</p>
      ) : (
        <>
          <div className="h-56" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap={6}>
                <CartesianGrid vertical={false} stroke="#EBE5DB" />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#DED5C8" }} tick={{ fill: "#7d7264", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#a69a88", fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "rgba(222,213,200,0.35)" }}
                  contentStyle={{ background: "#FBF9F5", border: "1px solid #DED5C8", borderRadius: 10, fontSize: 12, color: "#292824" }}
                  formatter={(v) => [Number(v).toFixed(1), "Afinidad"]}
                />
                <Bar dataKey="value" fill="#62594E" radius={[4, 4, 0, 0]} maxBarSize={36} />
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
        <div key={s.label} className="rounded-2xl border border-sand bg-paper p-5">
          <dt className="eyebrow">{s.label}</dt>
          <dd className="mt-2 font-heading text-3xl font-extrabold tabular-nums text-charcoal">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
