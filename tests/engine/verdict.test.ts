import { describe, expect, it } from "vitest";
import { makeCtx } from "@/engine/params";
import { QUICK_DEFAULTS, quickCalc, type QuickInput } from "@/engine/quick";
import {
  GOALS_DEFAULT,
  goalMisses,
  goalsFrom,
  resultByMonths,
  verdict,
  type Goals,
} from "@/engine/verdict";

const ctx = makeCtx({ today: "2026-12-07" });
const q = (o: Partial<QuickInput> = {}): QuickInput => ({
  ...QUICK_DEFAULTS,
  ...o,
});
const off: Goals = {
  resultadoMin: 0,
  retornoMin: 0,
  spreadMin: 0,
  prazoMax: 0,
  reformaM2Max: 0,
};

describe("veredito", () => {
  it("resultado ≤ 0 perde do banco", () => {
    const r = quickCalc(ctx, q({ preco: 790000, venda: 800000 }));
    expect(r.res!).toBeLessThanOrEqual(0);
    expect(verdict(r, GOALS_DEFAULT)).toMatchObject({
      label: "Perde do banco",
      tone: "neg",
    });
  });
  it("sem metas ligadas e resultado positivo bate as metas", () => {
    const r = quickCalc(ctx, q({ preco: 300000, venda: 900000 }));
    expect(r.res!).toBeGreaterThan(0);
    expect(verdict(r, off)).toEqual({
      label: "Bate as metas",
      tone: "pos",
      misses: [],
    });
  });
  it("uma meta faltando", () => {
    const r = quickCalc(
      ctx,
      q({ preco: 300000, venda: 900000, obraM: 12, vendaM: 12 }),
    );
    const v = verdict(r, { ...off, prazoMax: 18 });
    expect(v.label).toBe("Falta 1 meta");
    expect(v.tone).toBe("warn");
    expect(v.misses).toEqual(["prazo passa de 18 meses"]);
  });
  it("várias metas", () => {
    const r = quickCalc(
      ctx,
      q({ preco: 300000, venda: 900000, obraM: 12, vendaM: 12 }),
    );
    const v = verdict(r, {
      ...off,
      prazoMax: 18,
      resultadoMin: 10_000_000,
      reformaM2Max: 100,
    });
    expect(v.label).toBe("Falta 3 metas");
    expect(v.misses).toContain("resultado abaixo de R$ 10.000.000");
    expect(
      v.misses.some((m) => m.startsWith("reforma passa de R$ 100/m²")),
    ).toBe(true);
  });
  it("retorno e vantagem sobre o banco", () => {
    const r = quickCalc(ctx, q({ preco: 300000, venda: 900000 }));
    const m = goalMisses(r, { ...off, retornoMin: 1000, spreadMin: 1000 });
    expect(m).toEqual([
      "retorno abaixo de 1.000%",
      "vantagem sobre o banco menor que 1.000%",
    ]);
  });
  it("modos morar são neutros", () => {
    const r = quickCalc(ctx, q({ obj: "comprar_morar" }));
    expect(verdict(r, GOALS_DEFAULT)).toEqual({
      label: "Para morar",
      tone: "neutral",
      misses: [],
    });
  });
});

describe("metas da conta", () => {
  it("padrão", () => {
    expect(GOALS_DEFAULT).toEqual({
      resultadoMin: 50000,
      retornoMin: 20,
      spreadMin: 10,
      prazoMax: 18,
      reformaM2Max: 0,
    });
  });
  it("lê goal_* dos parâmetros", () => {
    expect(goalsFrom({ goal_prazoMax: 12, meta: 25 })).toEqual({
      ...GOALS_DEFAULT,
      prazoMax: 12,
    });
    expect(goalsFrom({ goal_resultadoMin: "abc" })).toEqual(GOALS_DEFAULT);
  });
});

describe("resultado × prazo", () => {
  it("mais meses, menos resultado; meses curtos demais são omitidos", () => {
    const pts = resultByMonths(ctx, q({ obraM: 3 }), [2, 6, 12, 24]);
    expect(pts.map((p) => p.m)).toEqual([6, 12, 24]);
    expect(pts[0].res).toBeGreaterThan(pts[1].res);
    expect(pts[1].res).toBeGreaterThan(pts[2].res);
    expect(pts[2].breakEven!).toBeGreaterThan(pts[0].breakEven!);
  });
});
