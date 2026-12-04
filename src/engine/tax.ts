import { isLeil } from "./catalog";
import { prmN, type ParamKey } from "./params";
import type { Ctx, Project } from "./types";

const has = (v: unknown) => v != null && v !== "";

/** IR sobre ganho de capital da pessoa física, por faixas (Lei 13.259/2016). */
export function irPF(g: number): number {
  if (!(g > 0)) return 0;
  const bands: [number, number][] = [
    [5e6, 0.15],
    [1e7, 0.175],
    [3e7, 0.2],
    [Infinity, 0.225],
  ];
  let t = 0;
  let lo = 0;
  for (const [hi, r] of bands) {
    if (g > lo) {
      t += (Math.min(g, hi) - lo) * r;
      lo = hi;
    }
  }
  return t;
}

export type AcqCosts = {
  leil: number;
  leilPct: number;
  itbi: number;
  rate: number;
  itbiBase: number;
  cart: number;
  adv: number;
  deb: number;
  corrC: number;
  desoc: number;
  acq: number;
};

/** Custos de aquisição por modalidade e cidade (porta de acqCosts() do v9). */
export function acqCosts(ctx: Ctx, p: Project, price: number): AcqCosts {
  const d = p.deal ?? {};
  const city = p.city || "DF";
  const m = d.mod || "mercado";
  const leilPct = has(d.leil) ? Number(d.leil) : prmN(ctx, p, "leil");
  const leil = isLeil(m) ? (price * leilPct) / 100 : 0;
  const rateKey = ((d.novo ? "itbiNovo_" : "itbi_") + city) as ParamKey;
  const rate = prmN(ctx, p, rateKey) / 100;
  const itbiBase =
    city === "SP" ? Math.max(price, Number(d.valRef) || 0) : price;
  const itbi = itbiBase * rate;
  const cart = has(d.cart)
    ? Number(d.cart)
    : (price * (m === "leilao_judicial" ? 0.8 : prmN(ctx, p, "cartorio"))) /
      100;
  const adv = has(d.adv)
    ? Number(d.adv)
    : isLeil(m)
      ? prmN(ctx, p, "advLeil")
      : m === "venda_direta"
        ? 4000
        : prmN(ctx, p, "certidoes");
  const deb = Number(d.deb) || 0;
  const corrC = m === "mercado" ? (price * (Number(d.corrC) || 0)) / 100 : 0;
  const desoc = d.ocup ? Number(d.desocC) || 0 : 0;
  return {
    leil,
    leilPct,
    itbi,
    rate,
    itbiBase,
    cart,
    adv,
    deb,
    corrC,
    desoc,
    acq: price + leil + itbi + cart + adv + deb + corrC + desoc,
  };
}

/** Tributos do lucro presumido sobre a receita de venda (PIS, COFINS, IRPJ com adicional, CSLL). */
export function pjTaxes(
  ctx: Ctx,
  p: Pick<Project, "params"> | null,
  revenue: number,
) {
  const pis = (revenue * prmN(ctx, p, "pis")) / 100;
  const cof = (revenue * prmN(ctx, p, "cofins")) / 100;
  const bIR = (revenue * prmN(ctx, p, "presIR")) / 100;
  const irpj = bIR * 0.15 + Math.max(0, bIR - 60000) * 0.1;
  const csll = ((revenue * prmN(ctx, p, "presCS")) / 100) * 0.09;
  return { pis, cof, irpj, csll, total: pis + cof + irpj + csll };
}
