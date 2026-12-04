import {
  CATALOG,
  FINISH,
  TPL0,
  type FinishKey,
  type RoomType,
} from "./catalog";
import type { CatalogItem, Ctx, Project } from "./types";

/** Parâmetros padrão do v9 (P0) e rótulos (PL). */
export const P0 = {
  cont: 10,
  perda: 8,
  bdi: 0,
  padrao: "intermediario",
  mult_economico: 0.75,
  mult_basico: 0.9,
  mult_intermediario: 1,
  mult_alto: 1.35,
  mult_luxo: 1.8,
  itbi_DF: 2,
  itbiNovo_DF: 1,
  itbi_SP: 3,
  itbiNovo_SP: 3,
  itbi_Outra: 3,
  itbiNovo_Outra: 3,
  cartorio: 1.5,
  certidoes: 2500,
  leil: 5,
  advLeil: 10000,
  corretagem: 5,
  marketing: 3000,
  juros: 12,
  meta: 20,
  tma: 11,
  k70: 70,
  comprovada: 100,
  pis: 0.65,
  cofins: 3,
  presIR: 8,
  presCS: 12,
  divRet: 10,
  minQuotes: 3,
  alcada: 20000,
  iptuM: 250,
  condoM: 800,
  utilM: 150,
};
export type ParamKey = keyof typeof P0;
export const PL: Record<ParamKey, [string, string, string]> = {
  cont: ["Contingência sobre o não contratado", "%", "Obra"],
  perda: [
    "Perdas de material (pisos, revestimentos, gesso, impermeabilização)",
    "%",
    "Obra",
  ],
  bdi: ["BDI (empreiteira global)", "%", "Obra"],
  padrao: ["Padrão de acabamento", "", "Obra"],
  mult_economico: ["Multiplicador econômico", "×", "Obra"],
  mult_basico: ["Multiplicador básico", "×", "Obra"],
  mult_intermediario: ["Multiplicador intermediário", "×", "Obra"],
  mult_alto: ["Multiplicador alto", "×", "Obra"],
  mult_luxo: ["Multiplicador luxo", "×", "Obra"],
  itbi_DF: ["ITBI DF, usado", "%", "Aquisição"],
  itbiNovo_DF: ["ITBI DF, novo (1ª transmissão)", "%", "Aquisição"],
  itbi_SP: ["ITBI São Paulo", "%", "Aquisição"],
  itbiNovo_SP: ["ITBI São Paulo, novo", "%", "Aquisição"],
  itbi_Outra: ["ITBI outras cidades", "%", "Aquisição"],
  itbiNovo_Outra: ["ITBI outras cidades, novo", "%", "Aquisição"],
  cartorio: ["Escritura e registro (sobre o preço)", "%", "Aquisição"],
  certidoes: ["Certidões e assessoria (compra no mercado)", "R$", "Aquisição"],
  leil: ["Comissão do leiloeiro", "%", "Aquisição"],
  advLeil: ["Advogado em leilão", "R$", "Aquisição"],
  iptuM: ["IPTU mensal típico", "R$", "Carregamento"],
  condoM: ["Condomínio mensal típico", "R$", "Carregamento"],
  utilM: ["Água, luz e gás mensal típico", "R$", "Carregamento"],
  corretagem: ["Corretagem na venda", "%", "Venda"],
  marketing: ["Marketing e home staging", "R$", "Venda"],
  juros: ["Juros do financiamento", "% a.a.", "Financeiro"],
  meta: ["Meta de margem líquida", "%", "Financeiro"],
  tma: ["Taxa mínima de atratividade (CDI)", "% a.a.", "Financeiro"],
  k70: ["Regra dos 70%: fator k", "%", "Financeiro"],
  comprovada: ["Reforma comprovada com nota (PF)", "%", "Fiscal"],
  pis: ["PIS (PJ)", "%", "Fiscal"],
  cofins: ["COFINS (PJ)", "%", "Fiscal"],
  presIR: ["Presunção IRPJ", "%", "Fiscal"],
  presCS: ["Presunção CSLL", "%", "Fiscal"],
  divRet: ["Retenção de dividendos acima de R$ 50 mil/mês", "%", "Fiscal"],
  minQuotes: ["Cotações mínimas para itens curva A", "nº", "Compras"],
  alcada: ["Alçada do gestor para aprovar pedidos", "R$", "Compras"],
};
export const PROJ_OVR: ParamKey[] = [
  "cont",
  "perda",
  "bdi",
  "padrao",
  "cartorio",
  "certidoes",
  "corretagem",
  "marketing",
  "juros",
  "meta",
  "tma",
  "comprovada",
  "minQuotes",
];

const set = (v: unknown) => v !== undefined && v !== null && v !== "";

export function makeCtx(partial: Partial<Ctx> = {}): Ctx {
  return {
    orgParams: {},
    catalogOverrides: {},
    customCatalog: [],
    today: new Date().toISOString().slice(0, 10),
    ...partial,
  };
}

/** Parâmetro em cascata: projeto → conta → padrão P0. */
export function prm(
  ctx: Ctx,
  p: Pick<Project, "params"> | null | undefined,
  k: ParamKey,
): number | string {
  const o = p?.params?.[k];
  if (set(o)) return o as number | string;
  const a = ctx.orgParams[k];
  if (set(a)) return a as number | string;
  return P0[k];
}

/** Versão numérica de prm (o v9 usava +prm(...)). */
export const prmN = (
  ctx: Ctx,
  p: Pick<Project, "params"> | null | undefined,
  k: ParamKey,
): number => Number(prm(ctx, p, k)) || 0;

const CAT_BY: Record<string, CatalogItem> = Object.fromEntries(
  CATALOG.map(([key, desc, unit, cat, p, mo]) => [
    key,
    { key, desc, unit, cat, p, mo },
  ]),
);

export function catItem(ctx: Ctx, key: string): CatalogItem | null {
  const base = CAT_BY[key] ?? ctx.customCatalog.find((x) => x.key === key);
  if (!base) return null;
  const c = ctx.catalogOverrides[key];
  let p: number = base.p;
  let mo: number = base.mo;
  if (c != null) {
    if (typeof c === "number") p = c;
    else {
      if (set(c.p)) p = Number(c.p);
      if (set(c.mo)) mo = Number(c.mo);
    }
  }
  return { ...base, p: Number(p) || 0, mo: Number(mo) || 0 };
}

export function allCatalog(ctx: Ctx): CatalogItem[] {
  return [...CATALOG.map((c) => c[0]), ...ctx.customCatalog.map((c) => c.key)]
    .map((k) => catItem(ctx, k))
    .filter((x): x is CatalogItem => !!x);
}

export function tplFor(ctx: Ctx, type: RoomType): [string, string][] {
  return ctx.templates?.[type] ?? TPL0[type] ?? [];
}

export function finishOf(f?: string | null): FinishKey | null {
  if (f === "medio") return "intermediario";
  return f && f in FINISH ? (f as FinishKey) : null;
}
