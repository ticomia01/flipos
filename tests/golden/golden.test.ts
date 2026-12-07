/* eslint-disable @typescript-eslint/no-explicit-any -- dados brutos do v9 */
import { describe, expect, it } from "vitest";
import { breakEven, mao, projectCalc, viab } from "@/engine";
import { makeCtx } from "@/engine/params";
import {
  QUICK_DEFAULTS,
  quickCalc,
  quickMao,
  type QuickInput,
} from "@/engine/quick";
import type { Project } from "@/engine/types";
import { loadV9 } from "./v9-harness";

/**
 * Teste de ouro: o motor TypeScript tem que dar os mesmos números que o FlipOS v9
 * para os mesmos dados. Divergência intencional única: impostos PJ da calculadora
 * rápida usam os parâmetros da conta (o v9 usava 3,65% etc. fixos).
 */

const TODAY = "2026-12-04";
const v9 = loadV9();
v9.setMe("t");

type Org = {
  id: string;
  name: string;
  members: Record<string, string>;
  params: Record<string, number | string>;
  updatedAt: number;
};

function setup(params: Org["params"] = {}) {
  const org: Org = {
    id: "o1",
    name: "Teste",
    members: { t: "dono" },
    params,
    updatedAt: Date.now(),
  };
  v9.setOrg(org);
  return { org, ctx: makeCtx({ orgParams: params, today: TODAY }) };
}

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function buildProjects() {
  const R = v9.ROOM_SETS;
  const apto = v9.newProject({
    name: "Apto 402",
    type: "apartamento",
    city: "DF",
    rooms: R.apartamento,
    price: 520000,
    arv: 820000,
  });
  const leilao = v9.newProject({
    name: "Leilão SP",
    type: "apartamento",
    city: "SP",
    rooms: R.compacto,
    mod: "leilao_judicial",
    ocup: true,
    price: 380000,
    arv: 700000,
    valRef: 650000,
  });
  const casa = v9.newProject({
    name: "Casa PJ",
    type: "casa",
    city: "DF",
    structure: "PJ",
    partners: ["a", "b"],
    rooms: R.casa,
    price: 900000,
    arv: 1600000,
  }) as Record<string, any>;
  casa.deal.finPct = 50;
  const [i1, i2] = casa.items.filter((i: any) => i.roomId);
  casa.quotes = [
    { id: "q1", itemId: i1.id, supId: "s1", value: 4000, date: TODAY },
  ];
  casa.orders = [
    {
      id: "o1",
      supId: "s1",
      date: TODAY,
      status: "aprovado",
      items: [{ itemId: i1.id, v: 4000 }],
      total: 4000,
    },
    {
      id: "o2",
      supId: "s1",
      date: TODAY,
      status: "aguardando",
      items: [{ itemId: i2.id, v: 2500 }],
      total: 2500,
    },
  ];
  casa.invoices = [
    {
      id: "n1",
      supId: "s1",
      date: TODAY,
      kind: "NF-e",
      total: 4200,
      alloc: [{ itemId: i1.id, v: 4200 }],
      inst: [
        {
          id: "a",
          due: "2026-11-01",
          v: 2100,
          paid: true,
          paidAt: "2026-11-01",
        },
        { id: "b", due: "2026-12-30", v: 2100, paid: false },
      ],
    },
  ];
  casa.items[3].fc = 9999;
  casa.rooms[0].finish = "alto";
  casa.rooms[1].svc = { piso: "nao" };
  return { apto, leilao, casa };
}

const PC_FIELDS = [
  "orc",
  "com",
  "paid",
  "prev",
  "mat",
  "mo",
  "contRes",
  "obra",
] as const;
const V_FIELDS = [
  "acq",
  "itbi",
  "cart",
  "leil",
  "adv",
  "desoc",
  "hold",
  "jur",
  "obra",
  "corr",
  "gross",
  "gain",
  "irpf",
  "pf",
  "taxPJ",
  "divT",
  "pj",
  "net",
  "tax",
  "equity",
  "roi",
  "roiA",
  "margin",
  "opp",
  "irrA",
] as const;

function compareProject(name: string, params: Org["params"]) {
  it(`${name} com parâmetros ${JSON.stringify(params)}`, () => {
    const { ctx } = setup(params);
    const p = buildProjects()[name as "apto"];
    const pv9 = v9.normP(clone(p));
    const pc9 = v9.projCalc(pv9);
    const vi9 = v9.viab(pv9, { pc: pc9 });
    const mine = clone(pv9) as unknown as Project;
    const pc = projectCalc(ctx, mine);
    const vi = viab(ctx, mine, { pc });
    for (const k of PC_FIELDS)
      expect(pc[k], `projectCalc.${k}`).toBeCloseTo(pc9[k], 2);
    for (const k of V_FIELDS) {
      if (vi9[k] == null) expect(vi[k], `viab.${k}`).toBeNull();
      else expect(vi[k] as number, `viab.${k}`).toBeCloseTo(vi9[k], 2);
    }
    expect(vi.cf).toHaveLength((vi9.cf as unknown as number[]).length);
    const m9 = v9.mao(pv9, pc9);
    const m = mao(ctx, mine, pc);
    if (m9 == null) expect(m).toBeNull();
    else expect(m!).toBeCloseTo(m9, 0);
    expect(breakEven(ctx, mine, pc)!).toBeCloseTo(v9.breakEven(pv9, pc9)!, 0);
  });
}

describe("ouro: projetos do v9", () => {
  for (const name of ["apto", "leilao", "casa"]) {
    compareProject(name, {});
    compareProject(name, {
      cont: 15,
      padrao: "alto",
      perda: 10,
      bdi: 12,
      corretagem: 6,
      tma: 13,
    });
  }
});

const Q_FIELDS = [
  "preco",
  "reforma",
  "leil",
  "itbi",
  "cart",
  "adv",
  "acq",
  "M",
  "hold",
  "jur",
  "outros",
  "aluguel",
  "total",
  "equity",
  "venda",
  "corr",
  "bruto",
  "ganho",
  "tax",
  "net",
  "opp",
  "res",
  "roi",
  "roiA",
  "margin",
  "desc",
  "m2",
  "sac",
  "price",
  "valoriz",
  "roiRef",
] as const;

function quickCases(): QuickInput[] {
  const out: QuickInput[] = [];
  for (const obj of ["flip", "comprar_morar", "reformar_morar"] as const)
    for (const mod of [
      "mercado",
      "venda_direta",
      "leilao_extra",
      "leilao_judicial",
    ] as const)
      for (const comp of ["PF", "PJ"] as const)
        for (const uf of ["DF", "SP"] as const)
          out.push({
            ...QUICK_DEFAULTS,
            obj,
            mod,
            comp,
            uf,
            valRef: uf === "SP" ? 560000 : null,
            vAtual: 450000,
            ocup: mod === "leilao_extra",
            finPct: obj === "comprar_morar" ? 70 : 20,
            refMet: mod === "venda_direta" ? "manual" : "cub",
            refManual: 120000,
            padrao: comp === "PJ" ? "alto" : "medio",
          });
  return out;
}

describe("ouro: calculadora rápida do v9", () => {
  it("48 combinações de objetivo × modalidade × PF/PJ × UF batem", () => {
    const { ctx } = setup({});
    for (const c of quickCases()) {
      const r9 = v9.cqCalc(clone(c));
      const r = quickCalc(ctx, c) as unknown as Record<string, number>;
      const tag = `${c.obj}/${c.mod}/${c.comp}/${c.uf}`;
      for (const k of Q_FIELDS) {
        if (r9[k] === undefined) continue;
        expect(r[k], `${tag} ${k}`).toBeCloseTo(r9[k], 2);
      }
      const m9 = v9.cqMao(clone(c));
      const m = quickMao(ctx, c);
      if (m9 == null) expect(m, tag).toBeNull();
      else expect(m!, tag).toBeCloseTo(m9, 0);
    }
  });

  it("divergência declarada: PJ segue a COFINS da conta", () => {
    const { ctx } = setup({ cofins: 4 });
    const c: QuickInput = { ...QUICK_DEFAULTS, comp: "PJ", venda: 800000 };
    const r9 = v9.cqCalc(clone(c));
    expect(quickCalc(ctx, c).tax! - r9.tax).toBeCloseTo(8000, 2);
  });
});
