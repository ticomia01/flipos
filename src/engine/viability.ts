import { projectCalc, type ProjectCalc } from "./budget";
import { daysBetween } from "./format";
import { prmN } from "./params";
import { acqCosts, irPF, pjTaxes, type AcqCosts } from "./tax";
import type { Ctx, Project } from "./types";

const has = (v: unknown) => v != null && v !== "";

export function monthsOf(p: Project) {
  const d = p.deal ?? {};
  const desocM = d.ocup ? Number(d.desocM) || 0 : 0;
  const obraM = Math.max(1, Number(d.obraMonths) || 3);
  const vendaM = Math.max(0, Number(d.vendaM) || 0);
  return { desocM, obraM, vendaM, M: desocM + obraM + vendaM };
}

/** Taxa interna de retorno mensal por bisseção; null se o fluxo não troca de sinal. */
export function irr(cf: number[]): number | null {
  const npv = (r: number) =>
    cf.reduce((s, v, i) => s + v / Math.pow(1 + r, i), 0);
  let lo = -0.99;
  let hi = 1;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (npv(lo) * npv(m) <= 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

/** Raiz por bisseção em [lo, hi]; null se f não troca de sinal. */
export function solve(
  f: (x: number) => number,
  lo: number,
  hi: number,
): number | null {
  let a = lo;
  let b = hi;
  if (!(f(a) * f(b) <= 0)) return null;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (f(a) * f(m) <= 0) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

export type ViabOpts = {
  price?: number;
  arv?: number;
  months?: number;
  obra?: number;
  pc?: ProjectCalc;
};

export type Viability = AcqCosts &
  ReturnType<typeof monthsOf> & {
    price: number;
    arv: number;
    months: number;
    city?: string;
    fin: number;
    jurosA: number;
    jur: number;
    holdM: number;
    hold: number;
    obra: number;
    corr: number;
    mkt: number;
    gross: number;
    ded: number;
    gain: number;
    isento: string;
    irpf: number;
    pf: number;
    pis: number;
    cof: number;
    irpj: number;
    csll: number;
    taxPJ: number;
    lpj: number;
    divT: number;
    pj: number;
    net: number;
    tax: number;
    mode: "PF" | "PJ";
    equity: number;
    roi: number;
    roiA: number;
    margin: number;
    opp: number;
    vsTma: number;
    cf: number[];
    irrA: number | null;
    perMonth: number;
  };

/** Viabilidade completa PF × PJ (porta de viab() do v9). */
export function viab(ctx: Ctx, p: Project, o: ViabOpts = {}): Viability {
  const d = p.deal ?? {};
  const pc = o.pc ?? projectCalc(ctx, p);
  const price = o.price ?? (Number(d.price) || 0);
  const arv = o.arv ?? (Number(d.arv) || 0);
  const mo = monthsOf(p);
  const M = Math.max(1, o.months ?? mo.M);
  const A = acqCosts(ctx, p, price);
  const fin = (price * (Number(d.finPct) || 0)) / 100;
  const jurosA = has(d.juros) ? Number(d.juros) : prmN(ctx, p, "juros");
  const jur = ((fin * jurosA) / 100 / 12) * M;
  const holdM =
    (Number(d.iptu) || 0) +
    (Number(d.condo) || 0) +
    (Number(d.util) || 0) +
    (Number(d.seguro) || 0);
  const hold = holdM * M + jur;
  const obra = o.obra ?? pc.obra;
  const corr = arv * (prmN(ctx, p, "corretagem") / 100);
  const mkt = prmN(ctx, p, "marketing");
  const gross = arv - corr - mkt - A.acq - hold - obra;
  // Pessoa física: ganho de capital
  const ded =
    price +
    A.itbi +
    A.cart +
    A.leil +
    A.corrC +
    A.deb +
    obra * (prmN(ctx, p, "comprovada") / 100);
  const gain = Math.max(0, arv - corr - ded);
  let isento = "";
  if (d.isUnico && arv <= 440000) isento = "único imóvel até R$ 440 mil";
  else if (d.is180) isento = "reinvestimento em 180 dias";
  const irpf = isento ? 0 : irPF(gain);
  const pf = gross - irpf;
  // PJ / SPE no lucro presumido
  const t = pjTaxes(ctx, p, arv);
  const taxPJ = t.total;
  const lpj = gross - taxPJ;
  const socios = Math.max(1, Number(d.socios) || 1);
  const mdist = Math.max(1, Number(d.mesesDist) || 1);
  const perMonth = Math.max(0, lpj) / socios / mdist;
  const divT =
    perMonth > 50000 ? (Math.max(0, lpj) * prmN(ctx, p, "divRet")) / 100 : 0;
  const pj = lpj - divT;
  const mode: "PF" | "PJ" = p.structure === "PF" ? "PF" : "PJ";
  const net = mode === "PJ" ? pj : pf;
  const tax = mode === "PJ" ? taxPJ + divT : irpf;
  const equity = A.acq - fin + obra + holdM * M;
  const roi = equity ? net / equity : 0;
  const roiA = Math.pow(Math.max(1e-9, 1 + roi), 12 / M) - 1;
  const margin = arv ? net / arv : 0;
  const tma = prmN(ctx, p, "tma") / 100;
  const opp = equity * (Math.pow(1 + tma, M / 12) - 1);
  const cf = new Array<number>(M + 1).fill(0);
  cf[0] -= A.acq - fin;
  const s0 = mo.desocM;
  for (let m = 1; m <= M; m++) {
    cf[m] -= holdM + (fin * jurosA) / 100 / 12;
    if (m > s0 && m <= s0 + mo.obraM) cf[m] -= obra / mo.obraM;
  }
  cf[M] += arv - corr - mkt - fin - tax;
  const irrM = irr(cf);
  const irrA = irrM == null ? null : Math.pow(1 + irrM, 12) - 1;
  return {
    price,
    arv,
    ...mo,
    M,
    months: M,
    city: p.city,
    ...A,
    fin,
    jurosA,
    jur,
    holdM,
    hold,
    obra,
    corr,
    mkt,
    gross,
    ded,
    gain,
    isento,
    irpf,
    pf,
    pis: t.pis,
    cof: t.cof,
    irpj: t.irpj,
    csll: t.csll,
    taxPJ,
    lpj,
    divT,
    pj,
    net,
    tax,
    mode,
    equity,
    roi,
    roiA,
    margin,
    opp,
    vsTma: net - opp,
    cf,
    irrA,
    perMonth,
  };
}

/** Lance máximo que ainda bate a meta de margem líquida. */
export function mao(ctx: Ctx, p: Project, pc: ProjectCalc): number | null {
  const meta = prmN(ctx, p, "meta") / 100;
  const arv = Number(p.deal?.arv) || 0;
  if (!arv) return null;
  return solve(
    (x) => viab(ctx, p, { price: x, pc }).net - meta * arv,
    0,
    arv * 1.5,
  );
}

/** Regra dos 70%: venda × k − obra. */
export function mao70(ctx: Ctx, p: Project, pc: ProjectCalc): number | null {
  const arv = Number(p.deal?.arv) || 0;
  if (!arv) return null;
  return arv * (prmN(ctx, p, "k70") / 100) - pc.obra;
}

/** Preço de venda em que o lucro líquido é zero. */
export function breakEven(
  ctx: Ctx,
  p: Project,
  pc: ProjectCalc,
): number | null {
  const arv = Number(p.deal?.arv) || 0;
  return solve(
    (x) => viab(ctx, p, { arv: x, pc }).net,
    0,
    Math.max(arv * 3, 1e6),
  );
}

/** Resultado realizado depois da venda, com o custo de obra efetivo. */
export function realized(
  ctx: Ctx,
  p: Project,
  pc: ProjectCalc,
): Viability | null {
  const s = p.sale ?? {};
  if (!Number(s.finalPrice)) return null;
  const d = p.deal ?? {};
  let months: number | undefined;
  if (d.acqDate && s.escrituraDate)
    months = Math.max(
      1,
      Math.round(daysBetween(d.acqDate, s.escrituraDate) / 30.4),
    );
  return viab(ctx, p, {
    pc,
    arv: Number(s.finalPrice),
    obra: Math.max(pc.paid, pc.com),
    months,
  });
}
