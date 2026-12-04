/** Constantes de domínio copiadas literalmente do FlipOS v9 (1-core.js). Não editar valores sem revisar o teste de ouro. */

export type CatKey =
  | "01"
  | "02"
  | "03"
  | "04"
  | "05"
  | "06"
  | "07"
  | "08"
  | "09"
  | "10"
  | "11"
  | "12"
  | "13";
export const CATS: [CatKey, string][] = [
  ["01", "Preliminares e demolição"],
  ["02", "Impermeabilização"],
  ["03", "Elétrica"],
  ["04", "Hidráulica"],
  ["05", "Gesso e forro"],
  ["06", "Revestimentos e pisos"],
  ["07", "Pintura"],
  ["08", "Louças, metais e bancadas"],
  ["09", "Esquadrias e vidros"],
  ["10", "Marcenaria"],
  ["11", "Iluminação e eletros"],
  ["12", "Limpeza e entrega"],
  ["13", "Projetos, ART e taxas"],
];
export const CATN = Object.fromEntries(CATS) as Record<CatKey, string>;
/** key, descrição, unidade, etapa, preço médio (material+MO), fração de mão de obra */
export const CATALOG: [string, string, string, CatKey, number, number][] = [
  ["protecao", "Proteção de pisos e áreas comuns", "m²", "01", 8, 0.5],
  ["entulho", "Remoção de entulho (caçamba)", "m²", "01", 18, 0.6],
  ["demo_piso", "Demolição de piso", "m²", "01", 35, 0.9],
  ["demo_parede", "Demolição de revestimento de parede", "m²", "01", 30, 0.9],
  ["imper", "Impermeabilização (manta líquida)", "m²", "02", 95, 0.45],
  ["el_quadro", "Quadro de distribuição novo", "un", "03", 1800, 0.35],
  ["el_ponto", "Ponto elétrico (tomada/interruptor)", "pt", "03", 120, 0.6],
  ["hid_ponto", "Ponto hidráulico (água/esgoto)", "pt", "04", 260, 0.55],
  ["forro", "Forro de gesso", "m²", "05", 85, 0.5],
  ["contrapiso", "Contrapiso / regularização", "m²", "06", 55, 0.55],
  ["piso", "Piso (material + assentamento)", "m²", "06", 180, 0.3],
  ["revest", "Revestimento de parede", "m²", "06", 170, 0.32],
  ["rodape", "Rodapé", "m", "06", 45, 0.35],
  [
    "pint_parede",
    "Pintura de paredes (massa + 2 demãos)",
    "m²",
    "07",
    28,
    0.65,
  ],
  ["pint_teto", "Pintura de teto", "m²", "07", 30, 0.65],
  ["pint_ext", "Pintura externa / textura", "m²", "07", 42, 0.6],
  ["vaso", "Bacia com caixa acoplada", "un", "08", 1400, 0.15],
  ["cuba", "Bancada com cuba (banheiro)", "un", "08", 2800, 0.2],
  ["metais_banho", "Metais de banho", "cj", "08", 1800, 0.15],
  ["metais_coz", "Metais de cozinha", "cj", "08", 1200, 0.15],
  ["bancada", "Bancada de pedra", "m", "08", 1100, 0.25],
  ["tanque", "Tanque com torneira", "un", "08", 650, 0.2],
  ["box", "Box de vidro", "un", "09", 1600, 0.15],
  ["porta", "Porta pronta com ferragens", "un", "09", 1100, 0.2],
  ["janela", "Janela / esquadria", "un", "09", 1900, 0.2],
  ["marc_coz", "Marcenaria de cozinha", "m", "10", 4200, 0.25],
  ["marc_arm", "Armário planejado", "m", "10", 2600, 0.25],
  ["luminaria", "Luminária / spot", "un", "11", 180, 0.3],
  ["limpeza", "Limpeza fina de entrega", "m²", "12", 12, 0.9],
  ["art", "ART/RRT e taxas", "vb", "13", 1500, 1],
  ["projeto", "Projeto de reforma (arquitetura)", "vb", "13", 4500, 1],
];
export const PERDA_CATS: string[] = ["02", "05", "06"];
export const FINISH_CATS: string[] = ["06", "08", "09", "10", "11"];
export type FinishKey =
  | "economico"
  | "basico"
  | "intermediario"
  | "alto"
  | "luxo";
export const FINISH: Record<FinishKey, [string, number]> = {
  economico: ["Econômico", 0.75],
  basico: ["Básico", 0.9],
  intermediario: ["Intermediário", 1],
  alto: ["Alto", 1.35],
  luxo: ["Luxo", 1.8],
};
export type RoomType =
  | "banheiro"
  | "cozinha"
  | "quarto"
  | "sala"
  | "servico"
  | "varanda"
  | "circulacao"
  | "fachada";
export const ROOM_TYPES: Record<RoomType, string> = {
  banheiro: "Banheiro",
  cozinha: "Cozinha",
  quarto: "Quarto",
  sala: "Sala",
  servico: "Área de serviço",
  varanda: "Varanda",
  circulacao: "Circulação",
  fachada: "Fachada e áreas comuns",
};
export const QCODES: Record<string, string> = {
  A: "área de piso",
  P: "perímetro",
  W: "parede líquida",
  WR: "parede revestida",
  WP: "parede pintada",
  RD: "rodapé",
  PT: "tomadas + interruptores",
  LZ: "pontos de luz",
  HA: "pontos de água + esgoto",
  MC: "marcenaria (m)",
  BC: "bancada (m)",
  PO: "portas",
  JA: "janelas",
  TA: "área total do imóvel",
};
export const TPL0: Record<RoomType, [string, string][]> = {
  banheiro: [
    ["demo_piso", "A"],
    ["demo_parede", "WR"],
    ["imper", "A*1.3"],
    ["contrapiso", "A"],
    ["piso", "A"],
    ["revest", "WR"],
    ["pint_parede", "WP"],
    ["forro", "A"],
    ["pint_teto", "A"],
    ["el_ponto", "PT"],
    ["luminaria", "LZ"],
    ["hid_ponto", "HA"],
    ["vaso", "1"],
    ["cuba", "1"],
    ["metais_banho", "1"],
    ["box", "1"],
    ["porta", "PO"],
    ["limpeza", "A"],
  ],
  cozinha: [
    ["demo_piso", "A"],
    ["demo_parede", "WR"],
    ["piso", "A"],
    ["revest", "WR"],
    ["pint_parede", "WP"],
    ["forro", "A"],
    ["pint_teto", "A"],
    ["el_ponto", "PT"],
    ["luminaria", "LZ"],
    ["hid_ponto", "HA"],
    ["metais_coz", "1"],
    ["bancada", "BC"],
    ["marc_coz", "MC"],
    ["limpeza", "A"],
  ],
  quarto: [
    ["demo_piso", "A"],
    ["piso", "A"],
    ["rodape", "RD"],
    ["pint_parede", "WP"],
    ["pint_teto", "A"],
    ["el_ponto", "PT"],
    ["luminaria", "LZ"],
    ["porta", "PO"],
    ["marc_arm", "MC"],
    ["limpeza", "A"],
  ],
  sala: [
    ["demo_piso", "A"],
    ["piso", "A"],
    ["rodape", "RD"],
    ["pint_parede", "WP"],
    ["forro", "A*0.3"],
    ["pint_teto", "A"],
    ["el_ponto", "PT"],
    ["luminaria", "LZ"],
    ["limpeza", "A"],
  ],
  servico: [
    ["demo_piso", "A"],
    ["imper", "A"],
    ["piso", "A"],
    ["revest", "WR"],
    ["pint_parede", "WP"],
    ["pint_teto", "A"],
    ["el_ponto", "PT"],
    ["hid_ponto", "HA"],
    ["tanque", "1"],
    ["limpeza", "A"],
  ],
  varanda: [
    ["demo_piso", "A"],
    ["imper", "A*1.2"],
    ["piso", "A"],
    ["pint_parede", "WP"],
    ["el_ponto", "PT"],
    ["luminaria", "LZ"],
    ["limpeza", "A"],
  ],
  circulacao: [
    ["piso", "A"],
    ["rodape", "RD"],
    ["pint_parede", "WP"],
    ["pint_teto", "A"],
    ["el_ponto", "PT"],
    ["luminaria", "LZ"],
  ],
  fachada: [
    ["pint_ext", "W"],
    ["luminaria", "LZ"],
    ["limpeza", "A"],
  ],
};
export const GEN_TPL: [string, string][] = [
  ["protecao", "TA"],
  ["entulho", "TA"],
  ["el_quadro", "1"],
  ["projeto", "1"],
  ["art", "1"],
];
export type RoomDef = {
  w: number;
  l: number;
  wet?: number;
  revH?: number;
  t?: number;
  i?: number;
  lz?: number;
  ag?: number;
  es?: number;
  mc?: number;
  bc?: number;
};
export const ROOM_DEF: Record<RoomType, RoomDef> = {
  banheiro: {
    w: 1.8,
    l: 2.4,
    wet: 1,
    revH: 2.6,
    t: 3,
    i: 1,
    lz: 2,
    ag: 3,
    es: 3,
    mc: 0,
    bc: 0,
  },
  cozinha: {
    w: 3,
    l: 3.2,
    wet: 1,
    revH: 1.2,
    t: 8,
    i: 2,
    lz: 3,
    ag: 2,
    es: 1,
    mc: 3,
    bc: 3,
  },
  quarto: { w: 3.2, l: 3.6, t: 5, i: 2, lz: 2, mc: 2 },
  sala: { w: 3.6, l: 5, t: 7, i: 2, lz: 4 },
  servico: {
    w: 1.6,
    l: 2.2,
    wet: 1,
    revH: 1.5,
    t: 3,
    i: 1,
    lz: 1,
    ag: 2,
    es: 2,
  },
  varanda: { w: 1.5, l: 3.5, t: 2, i: 1, lz: 2 },
  circulacao: { w: 1, l: 4, t: 2, i: 2, lz: 2 },
  fachada: { w: 0, l: 0, t: 0, lz: 2 },
};
export const ROOM_SETS: Record<
  "apartamento" | "casa" | "compacto",
  [RoomType, string][]
> = {
  apartamento: [
    ["sala", "Sala"],
    ["cozinha", "Cozinha"],
    ["servico", "Área de serviço"],
    ["quarto", "Quarto 1"],
    ["quarto", "Quarto 2"],
    ["banheiro", "Banheiro social"],
    ["banheiro", "Banheiro suíte"],
    ["circulacao", "Circulação"],
  ],
  casa: [
    ["sala", "Sala"],
    ["cozinha", "Cozinha"],
    ["servico", "Área de serviço"],
    ["quarto", "Quarto 1"],
    ["quarto", "Quarto 2"],
    ["quarto", "Suíte"],
    ["banheiro", "Banheiro social"],
    ["banheiro", "Banheiro suíte"],
    ["varanda", "Varanda"],
    ["circulacao", "Circulação"],
    ["fachada", "Fachada"],
  ],
  compacto: [
    ["sala", "Sala e cozinha"],
    ["quarto", "Quarto"],
    ["banheiro", "Banheiro"],
  ],
};
export const MODS = {
  mercado: "Mercado (particular ou imobiliária)",
  venda_direta: "Venda direta de banco",
  leilao_extra: "Leilão extrajudicial (Lei 9.514)",
  leilao_judicial: "Leilão judicial",
} as const;
export type Modality = keyof typeof MODS;
export const isLeil = (m?: string) =>
  m === "leilao_judicial" || m === "leilao_extra";
export const STRUCT = {
  PF: "Pessoa física",
  PJ: "PJ lucro presumido",
  SPE: "SPE (lucro presumido)",
} as const;
export type Structure = keyof typeof STRUCT;
export const ROLES = {
  dono: "Dono",
  admin: "Administrador",
  gestor: "Gestor de obra",
  comprador: "Comprador",
  financeiro: "Financeiro",
  socio: "Sócio / investidor",
  contador: "Contador",
  empreiteiro: "Empreiteiro / mestre",
} as const;
export type Role = keyof typeof ROLES;
export const FISCAL: [string, string, string, string][] = [
  [
    "IR ganho de capital PF",
    "15% até R$ 5 mi; 17,5% até R$ 10 mi; 20% até R$ 30 mi; 22,5% acima",
    "Lei 13.259/2016",
    "2016",
  ],
  [
    "Isenções PF",
    "Único imóvel até R$ 440 mil; reinvestimento em residência em 180 dias",
    "Lei 9.250/95 art. 23; Lei 11.196/05 art. 39",
    "—",
  ],
  [
    "Lucro presumido, atividade imobiliária",
    "PIS 0,65% + COFINS 3% sobre a receita; IRPJ 15% sobre 8% (+10% acima de R$ 60 mil/trimestre); CSLL 9% sobre 12%",
    "Lei 9.249/95; Lei 9.718/98",
    "—",
  ],
  [
    "Imóvel da PJ é estoque",
    "Vendido como receita da atividade, não como ganho de capital",
    "Solução de Consulta Cosit 95/2026",
    "2026",
  ],
  [
    "Dividendos",
    "10% retidos quando a empresa paga mais de R$ 50 mil por mês à mesma pessoa",
    "Lei 15.270/2025",
    "2026",
  ],
  [
    "IBS/CBS",
    "2026 é ano-teste; PF com mais de 3 imóveis vendidos no ano anterior vira contribuinte a partir de 2027",
    "LC 214/2025, art. 251",
    "2027",
  ],
  [
    "ITBI DF",
    "2% usado, 1% novo; base = valor de mercado declarado",
    "Lei distrital promulgada em dez/2025",
    "2025",
  ],
  [
    "ITBI São Paulo",
    "3% sobre o maior entre preço e valor venal de referência",
    "Lei municipal 11.154/91",
    "—",
  ],
];
