import { describe, expect, it } from "vitest";
import { newRoom, projectCalc, tplItems } from "@/engine/budget";
import { makeCtx } from "@/engine/params";
import { cleanObra, OBRA_EMPTY, toProject } from "@/modules/obra";

const ctx = makeCtx({ today: "2026-12-08" });
let n = 0;
const id = () => "id" + ++n;

describe("obra", () => {
  it("vazio limpo continua vazio", () => {
    expect(cleanObra({})).toEqual(OBRA_EMPTY);
    expect(cleanObra(null)).toEqual(OBRA_EMPTY);
  });

  it("cômodo do modelo gera orçamento e sobrevive à limpeza sem mudar o total", () => {
    const r = newRoom("banheiro", undefined, id);
    const o = { ...OBRA_EMPTY, rooms: [r], items: tplItems(ctx, r, id) };
    const prop = { id: "p", name: "Apto", area: 60, uf: "DF" };
    const before = projectCalc(ctx, toProject(prop, o));
    expect(before.orc).toBeGreaterThan(0);
    const after = projectCalc(ctx, toProject(prop, cleanObra(o)));
    expect(after.orc).toBeCloseTo(before.orc, 2);
  });

  it("nota rateada vira comprometido; parcela paga vira pago", () => {
    const o = cleanObra({
      items: [
        { id: "i1", cat: "07", desc: "Pintura", qty: 10, mat: 10, mo: 10 },
      ],
      invoices: [
        {
          id: "n1",
          total: 300,
          alloc: [{ itemId: "i1", v: 300 }],
          inst: [
            { id: "a", v: 150, paid: true },
            { id: "b", v: 150, paid: false, due: "2026-12-01" },
          ],
        },
      ],
    });
    const pc = projectCalc(
      ctx,
      toProject({ id: "p", name: "x", area: null, uf: null }, o),
    );
    expect(pc.orc).toBeCloseTo(200);
    expect(pc.com).toBe(300);
    expect(pc.paid).toBe(150);
    expect(pc.prev).toBe(300);
    expect(pc.overdue).toHaveLength(1);
  });

  it("limpeza corta lixo: tipo, acabamento, datas e números inválidos", () => {
    const o = cleanObra({
      padrao: "ouro",
      start: "amanhã",
      rooms: [{ id: "r", type: "castelo", finish: "ouro", w: -3 }],
      tasks: [{ name: "", dur: "x", pct: 300 }],
    });
    expect(o.padrao).toBe("");
    expect(o.start).toBe("");
    expect(o.rooms[0]).toMatchObject({ type: "sala", finish: "herdar", w: 3 });
    expect(o.tasks[0]).toMatchObject({ name: "Etapa", dur: 1, pct: 0 });
  });
});
