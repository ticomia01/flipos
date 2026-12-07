"use client";
import { MODS } from "@/engine/catalog";
import { brl, pct } from "@/engine/format";
import {
  QUICK_OBJ,
  quickCalc,
  quickMao,
  type QuickInput,
  type QuickResult,
} from "@/engine/quick";
import type { Ctx } from "@/engine/types";
import { verdict, type Goals } from "@/engine/verdict";

type Row = {
  l: string;
  f: (r: QuickResult, c: QuickInput) => string;
  v?: (r: QuickResult, c: QuickInput) => number | null;
  best?: "min" | "max";
};

const R = (v?: number | null) =>
  v == null || !Number.isFinite(v) ? "—" : brl(v);

/** Tabela lado a lado; o melhor valor de cada linha numérica fica destacado. */
export function Compare({
  ctx,
  goals,
  items,
}: {
  ctx: Ctx;
  goals: Goals;
  items: { id: string; name: string; input: QuickInput }[];
}) {
  if (items.length < 2) return null;
  const rs = items.map((s) => quickCalc(ctx, s.input));
  const rows: Row[] = [
    { l: "Objetivo", f: (_r, c) => QUICK_OBJ[c.obj] },
    { l: "Modalidade", f: (r, c) => (r.buy ? MODS[c.mod] : "—") },
    { l: "Compra", f: (r) => R(r.preco), v: (r) => r.preco, best: "min" },
    {
      l: "Custos da compra",
      f: (r) => R(r.acq - r.preco),
      v: (r) => r.acq - r.preco,
      best: "min",
    },
    { l: "Reforma", f: (r) => R(r.reforma), v: (r) => r.reforma, best: "min" },
    {
      l: "Carregamento e juros",
      f: (r) => R(r.hold + r.jur),
      v: (r) => r.hold + r.jur,
      best: "min",
    },
    {
      l: "Investimento total",
      f: (r) => R(r.total),
      v: (r) => r.total,
      best: "min",
    },
    { l: "Prazo", f: (r) => `${r.M} meses`, v: (r) => r.M, best: "min" },
    {
      l: "Impostos na venda",
      f: (r) => (r.flip ? R(r.tax) : "—"),
      v: (r) => (r.flip ? r.tax! : null),
      best: "min",
    },
    {
      l: "Lucro líquido",
      f: (r) => R(r.net ?? r.ganho ?? r.valoriz),
      v: (r) => r.net ?? r.ganho ?? r.valoriz ?? null,
      best: "max",
    },
    {
      l: "Margem / desconto",
      f: (r) =>
        r.flip ? pct(r.margin) : r.desc != null ? pct(r.desc) : pct(r.roiRef),
      v: (r) => r.margin ?? r.desc ?? r.roiRef ?? null,
      best: "max",
    },
    {
      l: "ROI",
      f: (r) => (r.flip ? pct(r.roi) : "—"),
      v: (r) => (r.flip ? r.roi! : null),
      best: "max",
    },
    {
      l: "Depois do custo de oportunidade",
      f: (r) => (r.flip ? R(r.res) : "—"),
      v: (r) => (r.flip ? r.res! : null),
      best: "max",
    },
    {
      l: "Lance ou oferta máxima",
      f: (_r, c) => R(quickMao(ctx, c)),
      v: (_r, c) => quickMao(ctx, c),
      best: "max",
    },
    { l: "Veredito", f: (r) => verdict(r, goals).label },
  ];
  return (
    <div className="scroll" style={{ marginTop: 24 }} data-testid="compare">
      <table>
        <thead>
          <tr>
            <th>Comparação</th>
            {items.map((s) => (
              <th className="num" key={s.id}>
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const vals = row.v
              ? rs.map((r, i) => row.v!(r, items[i].input))
              : [];
            const nums = vals.filter(
              (x): x is number => x != null && Number.isFinite(x),
            );
            const target =
              row.best && nums.length > 1 && new Set(nums).size > 1
                ? row.best === "min"
                  ? Math.min(...nums)
                  : Math.max(...nums)
                : null;
            return (
              <tr key={row.l}>
                <td>{row.l}</td>
                {rs.map((r, i) => (
                  <td
                    key={items[i].id}
                    className={`num ${target != null && vals[i] === target ? "hi" : ""}`}
                    style={
                      target != null && vals[i] === target
                        ? { fontWeight: 700 }
                        : undefined
                    }
                  >
                    {row.f(r, items[i].input)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="fine">Em destaque, o melhor valor de cada linha.</p>
    </div>
  );
}
