import { describe, expect, it } from "vitest";
import {
  genItems,
  itemCalc,
  newRoom,
  projectCalc,
  tplItems,
} from "@/engine/budget";
import { makeCtx } from "@/engine/params";
import type { Item, Project } from "@/engine/types";
import { quarto } from "./fixtures";

const ctx = makeCtx({ today: "2026-12-04" });
const piso: Item = {
  id: "i1",
  roomId: "q1",
  key: "piso",
  cat: "06",
  mode: "composicao",
  qtyCode: "A",
};
const base = (extra: Partial<Project> = {}): Project => ({
  id: "p",
  name: "P",
  rooms: [quarto()],
  items: [piso],
  ...extra,
});

describe("itemCalc", () => {
  it("piso no quarto 3×4, intermediário, perda 8%", () => {
    const c = itemCalc(ctx, base(), piso);
    expect(c.qty).toBe(12);
    expect(c.mat).toBeCloseTo(1632.96, 6);
    expect(c.mo).toBeCloseTo(648, 6);
    expect(c.orc).toBeCloseTo(2280.96, 6);
  });
  it("serviço desligado zera o item", () => {
    const p = base({ rooms: [{ ...quarto(), svc: { piso: "nao" } }] });
    const c = itemCalc(ctx, p, piso);
    expect(c.off).toBe(true);
    expect(c.orc).toBe(0);
  });
  it("padrão alto multiplica só o material das categorias de acabamento", () => {
    const p = base({ params: { padrao: "alto" } });
    const c = itemCalc(ctx, p, piso);
    expect(c.mat).toBeCloseTo(1632.96 * 1.35, 6);
    expect(c.mo).toBeCloseTo(648, 6);
    const pint: Item = {
      id: "i2",
      roomId: "q1",
      key: "pint_parede",
      cat: "07",
      qtyCode: "WP",
    };
    const c2 = itemCalc(ctx, p, pint);
    expect(c2.mult).toBe(1);
  });
  it("pedido, nota parcelada e previsão", () => {
    const p = base({
      orders: [
        { id: "o", status: "aprovado", items: [{ itemId: "i1", v: 3000 }] },
      ],
      invoices: [
        {
          id: "n",
          total: 2000,
          alloc: [{ itemId: "i1", v: 2000 }],
          inst: [
            { id: "a", v: 1000, paid: true },
            { id: "b", v: 1000, paid: false },
          ],
        },
      ],
    });
    const c = itemCalc(ctx, p, piso);
    expect(c.com).toBe(3000);
    expect(c.paid).toBe(1000);
    expect(c.prev).toBe(3000);
    expect(c.dev).toBeCloseTo(3000 - 2280.96, 6);
  });
  it("modo global usa preço unitário fechado", () => {
    const it2: Item = {
      id: "g",
      roomId: null,
      cat: "13",
      mode: "global",
      qty: 2,
      unit: 1000,
    };
    const c = itemCalc(ctx, base({ items: [it2] }), it2);
    expect(c.orc).toBe(2000);
  });
});

describe("projectCalc", () => {
  it("contingência só sobre o não contratado e curva ABC", () => {
    const p = base({
      orders: [
        { id: "o", status: "aprovado", items: [{ itemId: "i1", v: 1000 }] },
      ],
    });
    const pc = projectCalc(ctx, p);
    expect(pc.orc).toBeCloseTo(2280.96, 6);
    expect(pc.contRes).toBeCloseTo((2280.96 - 1000) * 0.1, 6);
    expect(pc.obra).toBeCloseTo(pc.prev + pc.contRes, 6);
    expect(pc.items[0].abc).toBe("A");
  });
  it("parcelas vencidas usam a data do contexto", () => {
    const p = base({
      invoices: [
        { id: "n", total: 500, inst: [{ id: "a", v: 500, due: "2026-11-01" }] },
      ],
    });
    const pc = projectCalc(ctx, p);
    expect(pc.overdue).toHaveLength(1);
  });
  it("projeto vazio não gera NaN", () => {
    const pc = projectCalc(ctx, { id: "v", name: "V" });
    expect(
      [pc.orc, pc.prev, pc.obra, pc.fin, pc.phys].every(Number.isFinite),
    ).toBe(true);
  });
});

describe("fábricas", () => {
  it("novo cômodo e itens do modelo", () => {
    let n = 0;
    const id = () => "id" + n++;
    const r = newRoom("banheiro", undefined, id);
    expect(r.name).toBe("Banheiro");
    expect(r.openings?.map((o) => o.kind)).toEqual(["porta", "janela"]);
    expect(r.openings?.[0].w).toBe(0.7);
    const its = tplItems(ctx, r, id);
    expect(its.map((i) => i.key)).toContain("box");
    expect(its.every((i) => i.roomId === r.id)).toBe(true);
    expect(genItems(ctx, id).map((i) => i.key)).toEqual([
      "protecao",
      "entulho",
      "el_quadro",
      "projeto",
      "art",
    ]);
  });
});
