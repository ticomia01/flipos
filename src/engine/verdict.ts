import { brl } from "./format";
import type { Ctx } from "./types";
import {
  quickBreakEven,
  quickCalc,
  type QuickInput,
  type QuickResult,
} from "./quick";

/** Metas de um negócio (0 = desligada). Valores em R$, % e meses. */
export type Goals = {
  resultadoMin: number;
  retornoMin: number;
  spreadMin: number;
  prazoMax: number;
  reformaM2Max: number;
};

export const GOALS_DEFAULT: Goals = {
  resultadoMin: 50000,
  retornoMin: 20,
  spreadMin: 10,
  prazoMax: 18,
  reformaM2Max: 0,
};

export const GOAL_LABELS: Record<keyof Goals, string> = {
  resultadoMin: "Resultado mínimo após o banco (R$)",
  retornoMin: "Retorno líquido mínimo (%)",
  spreadMin: "Vantagem mínima sobre o banco (pontos %)",
  prazoMax: "Prazo máximo (meses)",
  reformaM2Max: "Reforma máxima por m² (R$)",
};

export function goalsFrom(params: Record<string, unknown>): Goals {
  const g = { ...GOALS_DEFAULT };
  for (const k of Object.keys(g) as (keyof Goals)[]) {
    const v = params["goal_" + k];
    if (v === undefined || v === null || v === "") continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0) g[k] = n;
  }
  return g;
}

const pctTxt = (n: number) => `${n.toLocaleString("pt-BR")}%`;

export function goalMisses(r: QuickResult, g: Goals): string[] {
  if (!r.flip) return [];
  const out: string[] = [];
  const res = r.res ?? 0;
  const roi = (r.roi ?? 0) * 100;
  const bank = (r.bank ?? 0) * 100;
  if (g.resultadoMin > 0 && res < g.resultadoMin)
    out.push(`resultado abaixo de ${brl(g.resultadoMin)}`);
  if (g.retornoMin > 0 && roi < g.retornoMin)
    out.push(`retorno abaixo de ${pctTxt(g.retornoMin)}`);
  if (g.spreadMin > 0 && roi - bank < g.spreadMin)
    out.push(`vantagem sobre o banco menor que ${pctTxt(g.spreadMin)}`);
  if (g.prazoMax > 0 && r.M > g.prazoMax)
    out.push(`prazo passa de ${g.prazoMax} meses`);
  if (g.reformaM2Max > 0 && r.reforma / r.area > g.reformaM2Max)
    out.push(
      `reforma passa de ${brl(g.reformaM2Max)}/m² (${brl(r.reforma / r.area)}/m²)`,
    );
  return out.map((m) => m.replace(/\s/g, " "));
}

export type Verdict = {
  label: string;
  tone: "pos" | "warn" | "neg" | "neutral";
  misses: string[];
};

export function verdict(r: QuickResult, g: Goals): Verdict {
  if (!r.flip) return { label: "Para morar", tone: "neutral", misses: [] };
  if ((r.res ?? 0) <= 0)
    return { label: "Perde do banco", tone: "neg", misses: goalMisses(r, g) };
  const misses = goalMisses(r, g);
  if (!misses.length) return { label: "Bate as metas", tone: "pos", misses };
  return {
    label:
      misses.length === 1 ? "Falta 1 meta" : `Falta ${misses.length} metas`,
    tone: "warn",
    misses,
  };
}

/** Resultado e venda de empate se o negócio inteiro durar `m` meses. */
export function resultByMonths(
  ctx: Ctx,
  i: QuickInput,
  months: number[],
): { m: number; res: number; breakEven: number | null }[] {
  const fixed = (i.ocup ? Number(i.desocM) || 0 : 0) + (Number(i.obraM) || 0);
  return months
    .filter((m) => m >= fixed)
    .map((m) => {
      const c = { ...i, vendaM: m - fixed };
      return {
        m,
        res: quickCalc(ctx, c).res ?? 0,
        breakEven: quickBreakEven(ctx, c),
      };
    });
}
