import { isLeil, type Modality } from "./catalog";
import { prmN } from "./params";
import { irPF, pjTaxes } from "./tax";
import type { Ctx } from "./types";
import { solve } from "./viability";

/** Calculadora rápida: planilha do Turchi (CUB) + calculadora de leilão + modos morar (porta de cqCalc() do v9). */

export const QUICK_UF = {
  DF: { n: "Brasília/DF", cub: 2416.66, itbi: 2, itbiNovo: 1 },
  SP: { n: "São Paulo/SP", cub: 0, itbi: 3, itbiNovo: 3 },
  Outra: { n: "Outra UF", cub: 0, itbi: 3, itbiNovo: 3 },
} as const;
export const CUB_DF_PADRAO = 2416.66;
export const QUICK_OBJ = {
  flip: "Comprar, reformar e vender",
  comprar_morar: "Comprar e reformar para morar",
  reformar_morar: "Só reformar para morar",
} as const;
export type Objective = keyof typeof QUICK_OBJ;

type N = number | null;
export type QuickInput = {
  nome: string;
  obj: Objective;
  mod: Modality;
  vend: "PF" | "PJ";
  comp: "PF" | "PJ";
  uf: keyof typeof QUICK_UF;
  novo: boolean;
  tipo: string;
  area: number;
  preco: number;
  valRef: N;
  vMenor: N;
  vMaior: N;
  venda: number;
  vAtual: N;
  refMet: "cub" | "manual" | "projeto";
  cub: N;
  rel: number;
  tipol: "residencial" | "comercial";
  padrao: "baixo" | "medio" | "alto";
  turno: "diurno" | "noturno";
  seca: number;
  molhada: number;
  refManual: number;
  refProj: string;
  obraM: number;
  vendaM: number;
  condo: number;
  extra: number;
  iptuA: number;
  util: number;
  leil: N;
  itbi: N;
  cart: N;
  adv: N;
  deb: number;
  ocup: boolean;
  desocC: number;
  desocM: number;
  corrC: number;
  serv: number;
  contab: number;
  outras: number;
  finPct: number;
  jurosA: number;
  finPrazo: number;
  corrV: number;
  comprov: number;
  isUnico: boolean;
  is180: boolean;
  /** custo de oportunidade, % ao mês */
  oppM: number;
  aluguel: number;
};

export const QUICK_DEFAULTS: QuickInput = {
  nome: "",
  obj: "flip",
  mod: "mercado",
  vend: "PF",
  comp: "PF",
  uf: "DF",
  novo: false,
  tipo: "apartamento",
  area: 100,
  preco: 500000,
  valRef: null,
  vMenor: null,
  vMaior: null,
  venda: 800000,
  vAtual: null,
  refMet: "cub",
  cub: null,
  rel: 1.5,
  tipol: "residencial",
  padrao: "medio",
  turno: "diurno",
  seca: 60,
  molhada: 20,
  refManual: 0,
  refProj: "",
  obraM: 3,
  vendaM: 3,
  condo: 800,
  extra: 0,
  iptuA: 2400,
  util: 150,
  leil: null,
  itbi: null,
  cart: null,
  adv: null,
  deb: 0,
  ocup: false,
  desocC: 15000,
  desocM: 4,
  corrC: 0,
  serv: 15000,
  contab: 3000,
  outras: 1000,
  finPct: 0,
  jurosA: 11,
  finPrazo: 360,
  corrV: 5,
  comprov: 100,
  isUnico: false,
  is180: false,
  oppM: 0.9,
  aluguel: 0,
};

/** Valores automáticos quando o campo está vazio. */
export function quickDefaults(c: QuickInput) {
  const uf = QUICK_UF[c.uf] ?? QUICK_UF.Outra;
  return {
    leil: isLeil(c.mod) ? 5 : 0,
    itbi: c.novo ? uf.itbiNovo : uf.itbi,
    cart: Math.round(
      (Number(c.preco) || 0) * (c.mod === "leilao_judicial" ? 0.008 : 0.015),
    ),
    adv: isLeil(c.mod) ? 10000 : c.mod === "venda_direta" ? 4000 : 3000,
    cub: uf.cub || CUB_DF_PADRAO,
  };
}

const val = (
  c: QuickInput,
  k: "leil" | "itbi" | "cart" | "adv" | "cub",
): number => {
  const v = c[k];
  return v === null || v === undefined || (v as unknown) === ""
    ? quickDefaults(c)[k]
    : Number(v);
};

const MULT = {
  tipol: { residencial: 1, comercial: 1.25 },
  padrao: { baixo: 0.8, medio: 1, alto: 1.2 },
  turno: { diurno: 1, noturno: 1.2 },
} as const;

export function reformaCub(c: QuickInput, cub: number): number {
  const mult =
    MULT.tipol[c.tipol] * MULT.padrao[c.padrao] * MULT.turno[c.turno];
  const cubM2 = cub * (Number(c.rel) || 0) * mult;
  return ((Number(c.seca) || 0) * 0.8 + (Number(c.molhada) || 0) * 1.2) * cubM2;
}

export type QuickOpts = {
  preco?: number;
  venda?: number;
  refF?: number;
  obraBudget?: number;
};

export type QuickResult = {
  c: QuickInput;
  flip: boolean;
  buy: boolean;
  preco: number;
  area: number;
  cubM2: number;
  reforma: number;
  leil: number;
  itbi: number;
  cart: number;
  adv: number;
  deb: number;
  corrC: number;
  desoc: number;
  acq: number;
  M: number;
  holdM: number;
  hold: number;
  fin: number;
  jur: number;
  outros: number;
  aluguel: number;
  total: number;
  equity: number;
  // flip
  venda?: number;
  corr?: number;
  bruto?: number;
  ganho?: number;
  tax?: number;
  isento?: string;
  net?: number;
  opp?: number;
  res?: number;
  roi?: number;
  roiA?: number;
  margin?: number;
  bank?: number;
  // morar
  desc?: number;
  m2?: number;
  m2Mkt?: number;
  sac?: number;
  price?: number;
  vA?: number;
  valoriz?: number;
  roiRef?: number;
};

export function quickCalc(
  ctx: Ctx,
  input: QuickInput,
  o: QuickOpts = {},
): QuickResult {
  const c: QuickInput = {
    ...input,
    ...(o.preco != null ? { preco: o.preco } : {}),
    ...(o.venda != null ? { venda: o.venda } : {}),
  };
  const n = (k: keyof QuickInput) => Number(c[k]) || 0;
  const flip = c.obj === "flip";
  const buy = c.obj !== "reformar_morar";
  const preco = buy ? n("preco") : 0;
  const area = Math.max(1, n("area"));
  const cub = val(c, "cub");
  const cubM2 =
    cub *
    n("rel") *
    MULT.tipol[c.tipol] *
    MULT.padrao[c.padrao] *
    MULT.turno[c.turno];
  let reforma =
    c.refMet === "cub"
      ? reformaCub(c, cub)
      : c.refMet === "projeto"
        ? Number(o.obraBudget) || 0
        : n("refManual");
  if (o.refF) reforma *= o.refF;
  const leil = (preco * val(c, "leil")) / 100;
  const itbiBase = c.uf === "SP" ? Math.max(preco, n("valRef")) : preco;
  const itbi = buy ? (itbiBase * val(c, "itbi")) / 100 : 0;
  const cart = buy ? val(c, "cart") : 0;
  const adv = buy ? val(c, "adv") : 0;
  const deb = buy ? n("deb") : 0;
  const corrC = (preco * n("corrC")) / 100;
  const desoc = buy && c.ocup ? n("desocC") : 0;
  const acq = preco + leil + itbi + cart + adv + deb + corrC + desoc;
  const desocM = buy && c.ocup ? n("desocM") : 0;
  const M = desocM + n("obraM") + (flip ? n("vendaM") : 0);
  const holdM = n("condo") + n("extra") + n("iptuA") / 12 + n("util");
  const hold = c.obj === "reformar_morar" ? 0 : holdM * M;
  const fin = (preco * n("finPct")) / 100;
  const jur = ((fin * n("jurosA")) / 1200) * M;
  const outros = n("serv") + (flip ? n("contab") : 0) + n("outras");
  const aluguel = flip ? 0 : n("aluguel") * (desocM + n("obraM"));
  const total = acq + reforma + hold + jur + outros + aluguel;
  const equity = Math.max(1, total - fin);
  const r: QuickResult = {
    c,
    flip,
    buy,
    preco,
    area,
    cubM2,
    reforma,
    leil,
    itbi,
    cart,
    adv,
    deb,
    corrC,
    desoc,
    acq,
    M,
    holdM,
    hold,
    fin,
    jur,
    outros,
    aluguel,
    total,
    equity,
  };
  if (flip) {
    const venda = n("venda");
    const corr = (venda * n("corrV")) / 100;
    const bruto = venda - corr - total;
    let tax = 0;
    let ganho = 0;
    let isento = "";
    if (c.comp === "PF") {
      const custoFiscal =
        preco +
        itbi +
        cart +
        leil +
        corrC +
        deb +
        ((reforma + n("serv")) * n("comprov")) / 100;
      ganho = Math.max(0, venda - corr - custoFiscal);
      if (c.isUnico && venda <= 440000)
        isento = "Único imóvel vendido por até R$ 440 mil";
      else if (c.is180) isento = "Reinvestimento em residência em 180 dias";
      tax = isento ? 0 : irPF(ganho);
    } else tax = pjTaxes(ctx, null, venda).total;
    const net = bruto - tax;
    const opp = equity * (Math.pow(1 + n("oppM") / 100, M) - 1);
    Object.assign(r, {
      venda,
      corr,
      bruto,
      ganho,
      tax,
      isento,
      net,
      opp,
      res: net - opp,
      roi: net / equity,
      roiA: M > 0 ? Math.pow(Math.max(1e-9, 1 + net / equity), 12 / M) - 1 : 0,
      margin: venda ? net / venda : 0,
      bank: opp / equity,
    });
  } else if (c.obj === "comprar_morar") {
    const venda = n("venda");
    const i = n("jurosA") / 1200;
    const Np = Math.max(1, n("finPrazo"));
    Object.assign(r, {
      venda,
      ganho: venda - total,
      desc: venda ? (venda - total) / venda : 0,
      m2: total / area,
      m2Mkt: venda / area,
      sac: fin ? fin / Np + fin * i : 0,
      price: fin ? (i ? (fin * i) / (1 - Math.pow(1 + i, -Np)) : fin / Np) : 0,
    });
  } else {
    const vA = n("vAtual");
    const vD = n("venda");
    Object.assign(r, {
      vA,
      venda: vD,
      valoriz: vD - vA,
      roiRef: total ? (vD - vA) / total : 0,
      m2: total / area,
    });
  }
  return r;
}

export function quickMao(ctx: Ctx, c: QuickInput): number | null {
  const meta = prmN(ctx, null, "meta") / 100;
  if (c.obj !== "flip" || !Number(c.venda)) return null;
  return solve(
    (x) => (quickCalc(ctx, c, { preco: x }).net ?? 0) - meta * c.venda,
    0,
    Number(c.venda) * 1.5,
  );
}

export function quickBreakEven(ctx: Ctx, c: QuickInput): number | null {
  if (c.obj !== "flip") return null;
  return solve(
    (x) => quickCalc(ctx, c, { venda: x }).net ?? 0,
    0,
    Math.max(Number(c.venda) * 3, 1e6),
  );
}

/** Avisos por modalidade, vendedor, comprador e local (textos do v9). */
export function quickNotes(c: QuickInput): [string, string][] {
  const N: [string, string][] = [];
  const m = c.mod;
  if (c.obj !== "reformar_morar") {
    if (m === "leilao_judicial")
      N.push([
        "Leilão judicial",
        "Comissão do leiloeiro definida no edital (normalmente 5%). Débitos de IPTU anteriores se sub-rogam no preço (CTN art. 130, parágrafo único); condomínio depende do edital. Dá para parcelar (CPC art. 895: 25% de entrada e até 30 parcelas). Sem escritura: o registro é da carta de arrematação. Conte o prazo de imissão na posse.",
      ]);
    if (m === "leilao_extra")
      N.push([
        "Leilão extrajudicial",
        "Imóvel retomado por alienação fiduciária (Lei 9.514/97). Comissão de 5% paga pelo comprador. Em leilões da Caixa, condomínio e IPTU atrasados ficam com o comprador. Se ocupado, a desocupação é do comprador, por reintegração de posse (liminar em 60 dias, art. 30).",
      ]);
    if (m === "venda_direta")
      N.push([
        "Venda direta de banco",
        "Sem leiloeiro. Na Caixa, o imóvel é vendido no estado em que está, a desocupação é do comprador e débitos seguem o edital. Financiamento e FGTS dependem do imóvel e exigem análise de crédito antes da proposta.",
      ]);
    if (m === "mercado")
      N.push([
        "Mercado",
        "Corretagem da compra normalmente é paga pelo vendedor. Verifique matrícula, ônus e débitos de condomínio e IPTU antes de assinar.",
      ]);
    N.push([
      "Vendedor " + c.vend,
      c.vend === "PJ"
        ? "Peça CNDs da empresa (federal, trabalhista, FGTS) e o contrato social de quem assina. Venda por PJ pode ter IBS/CBS embutido no preço a partir de 2027."
        : "Peça certidões do vendedor e do cônjuge (cíveis, fiscais, trabalhistas, protestos) para evitar fraude contra credores.",
    ]);
    N.push([
      "Comprador " + c.comp,
      c.comp === "PJ"
        ? "O imóvel entra como estoque (Cosit 95/2026) e a venda é tributada no lucro presumido, cerca de 6,7% da receita. Integralizar imóvel de PF numa empresa imobiliária não tem imunidade de ITBI (CF art. 156, §2º, I)."
        : "Na venda paga IR sobre ganho de capital de 15% a 22,5%. Reforma só abate com nota fiscal e declaração no IRPF. A partir de 2027, mais de 3 imóveis vendidos no ano anterior tornam a PF contribuinte de IBS/CBS.",
    ]);
    if (c.uf === "DF")
      N.push([
        "ITBI DF",
        "2% para usados e 1% para novos na primeira transmissão. Desde dez/2025 a base é o valor de mercado declarado, não a tabela do GDF.",
      ]);
    if (c.uf === "SP")
      N.push([
        "ITBI São Paulo",
        "3% sobre o maior valor entre o preço e o valor venal de referência.",
      ]);
  }
  if (c.refMet === "cub")
    N.push([
      "Estimativa por CUB",
      "Método da sua planilha: CUB × relação custo/CUB × tipologia × padrão × turno, com peso 0,8 na área seca e 1,2 na molhada. CUB-DF R8-N out/2026: R$ 2.416,66 (Sinduscon-DF). É uma ordem de grandeza; o orçamento por cômodo do projeto é o número para decidir.",
    ]);
  return N;
}
