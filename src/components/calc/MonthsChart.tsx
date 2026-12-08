"use client";
import { kBRL } from "@/engine/format";
import type { QuickInput } from "@/engine/quick";
import type { Ctx } from "@/engine/types";
import { resultByMonths } from "@/engine/verdict";

export const SERIES_COLORS = [
  "var(--teal)",
  "var(--ink)",
  "var(--sig)",
  "var(--sage)",
];
const MONTHS = [3, 6, 9, 12, 15, 18, 24, 30, 36, 48];

/** Resultado após o custo de oportunidade conforme o prazo total do negócio, uma linha por cenário. */
export function MonthsChart({
  ctx,
  series,
  prazoMax,
}: {
  ctx: Ctx;
  series: { name: string; input: QuickInput }[];
  prazoMax?: number;
}) {
  const data = series
    .filter((s) => s.input.obj === "flip")
    .map((s) => ({ name: s.name, pts: resultByMonths(ctx, s.input, MONTHS) }));
  const all = data.flatMap((d) => d.pts.map((p) => p.res));
  if (!all.length) return null;
  const W = 640,
    H = 240,
    l = 64,
    r = 12,
    t = 12,
    b = 30;
  const ymin = Math.min(0, ...all),
    ymax = Math.max(0, ...all);
  const span = ymax - ymin || 1;
  const x = (m: number) =>
    l + ((m - MONTHS[0]) / (MONTHS.at(-1)! - MONTHS[0])) * (W - l - r);
  const y = (v: number) => t + (1 - (v - ymin) / span) * (H - t - b);
  const ticks = [ymin, ymin + span / 2, ymax];
  return (
    <figure style={{ margin: 0 }} aria-label="Resultado conforme o prazo">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        style={{ display: "block" }}
      >
        <title>Resultado após o banco conforme o prazo total</title>
        {ticks.map((v, i) => (
          <g key={i}>
            <line
              x1={l}
              x2={W - r}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--line)"
              strokeWidth={0.5}
            />
            <text
              x={l - 8}
              y={y(v) + 4}
              textAnchor="end"
              fontSize={11}
              fill="var(--dim)"
            >
              {kBRL(v)}
            </text>
          </g>
        ))}
        <line
          x1={l}
          x2={W - r}
          y1={y(0)}
          y2={y(0)}
          stroke="var(--mid)"
          strokeWidth={1}
        />
        {prazoMax ? (
          <line
            x1={x(prazoMax)}
            x2={x(prazoMax)}
            y1={t}
            y2={H - b}
            stroke="var(--line2)"
            strokeDasharray="3 3"
          />
        ) : null}
        {MONTHS.map((m) => (
          <text
            key={m}
            x={x(m)}
            y={H - 10}
            textAnchor="middle"
            fontSize={11}
            fill="var(--dim)"
          >
            {m}
          </text>
        ))}
        {data.map((d, i) => (
          <polyline
            key={d.name + i}
            fill="none"
            stroke={SERIES_COLORS[i % 4]}
            strokeWidth={2}
            points={d.pts.map((p) => `${x(p.m)},${y(p.res)}`).join(" ")}
          >
            <title>{d.name}</title>
          </polyline>
        ))}
      </svg>
      <figcaption className="legend">
        {data.map((d, i) => (
          <span key={d.name + i} className="sw">
            <i
              style={{
                display: "inline-block",
                width: 14,
                height: 3,
                background: SERIES_COLORS[i % 4],
                marginRight: 6,
                verticalAlign: "middle",
              }}
            />
            {d.name}
          </span>
        ))}
        <span>
          meses no eixo horizontal
          {prazoMax ? `; tracejado = prazo máximo (${prazoMax})` : ""}
        </span>
      </figcaption>
    </figure>
  );
}
