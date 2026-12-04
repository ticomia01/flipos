import { describe, expect, it } from "vitest";
import { projectCalc } from "@/engine/budget";
import { makeCtx } from "@/engine/params";
import { acqCosts, irPF } from "@/engine/tax";
import type { Project } from "@/engine/types";
import { breakEven, irr, mao, mao70, solve, viab } from "@/engine/viability";

const ctx = makeCtx({ today: "2026-12-04" });
const proj = (
  deal: Project["deal"],
  extra: Partial<Project> = {},
): Project => ({
  id: "p",
  name: "P",
  city: "DF",
  structure: "PF",
  deal: { mod: "mercado", obraMonths: 3, vendaM: 4, ...deal },
  ...extra,
});

describe("irPF", () => {
  it("faixas progressivas", () => {
    expect(irPF(0)).toBe(0);
    expect(irPF(-5)).toBe(0);
    expect(irPF(100_000)).toBe(15_000);
    expect(irPF(6_000_000)).toBeCloseTo(5e6 * 0.15 + 1e6 * 0.175, 6);
  });
});

describe("acqCosts", () => {
  it("DF usado e novo, mercado", () => {
    const a = acqCosts(ctx, proj({}), 500_000);
    expect(a.itbi).toBe(10_000);
    expect(a.cart).toBe(7_500);
    expect(a.adv).toBe(2_500);
    expect(a.leil).toBe(0);
    expect(acqCosts(ctx, proj({ novo: true }), 500_000).itbi).toBe(5_000);
  });
  it("SP usa o maior entre preço e valor venal", () => {
    const a = acqCosts(ctx, proj({ valRef: 620_000 }, { city: "SP" }), 500_000);
    expect(a.itbiBase).toBe(620_000);
    expect(a.itbi).toBeCloseTo(18_600, 6);
  });
  it("leilão judicial: leiloeiro 5%, cartório 0,8%, advogado", () => {
    const a = acqCosts(ctx, proj({ mod: "leilao_judicial" }), 300_000);
    expect(a.leil).toBe(15_000);
    expect(a.cart).toBeCloseTo(2_400, 6);
    expect(a.adv).toBe(10_000);
  });
  it("desocupação só quando ocupado", () => {
    expect(
      acqCosts(
        ctx,
        proj({ mod: "leilao_extra", ocup: true, desocC: 15_000 }),
        300_000,
      ).desoc,
    ).toBe(15_000);
    expect(
      acqCosts(ctx, proj({ mod: "leilao_extra", desocC: 15_000 }), 300_000)
        .desoc,
    ).toBe(0);
  });
  it("venda direta: assessoria de 4 mil", () => {
    expect(acqCosts(ctx, proj({ mod: "venda_direta" }), 300_000).adv).toBe(
      4_000,
    );
  });
});

describe("viab", () => {
  it("impostos PJ do lucro presumido", () => {
    const p = proj({ price: 500_000, arv: 800_000 }, { structure: "PJ" });
    const v = viab(ctx, p, { pc: projectCalc(ctx, p) });
    expect(v.pis).toBeCloseTo(5_200, 6);
    expect(v.cof).toBeCloseTo(24_000, 6);
    expect(v.irpj).toBeCloseTo(10_000, 6);
    expect(v.csll).toBeCloseTo(8_640, 6);
    expect(v.mode).toBe("PJ");
  });
  it("PF isenta no único imóvel até 440 mil", () => {
    const p = proj({ price: 200_000, arv: 400_000, isUnico: true });
    const v = viab(ctx, p);
    expect(v.irpf).toBe(0);
    expect(v.isento).toContain("440");
  });
  it("venda zerada não gera NaN e mao é null", () => {
    const p = proj({ price: 300_000, arv: 0 });
    const pc = projectCalc(ctx, p);
    const v = viab(ctx, p, { pc });
    for (const [k, x] of Object.entries(v))
      if (typeof x === "number") expect(Number.isFinite(x), k).toBe(true);
    expect(v.margin).toBe(0);
    expect(mao(ctx, p, pc)).toBeNull();
    expect(mao70(ctx, p, pc)).toBeNull();
  });
  it("lance máximo e ponto de equilíbrio resolvem o lucro", () => {
    const p = proj({ price: 400_000, arv: 800_000 });
    const pc = projectCalc(ctx, p);
    const m = mao(ctx, p, pc)!;
    expect(viab(ctx, p, { price: m, pc }).net).toBeCloseTo(0.2 * 800_000, 0);
    const be = breakEven(ctx, p, pc)!;
    expect(viab(ctx, p, { arv: be, pc }).net).toBeCloseTo(0, 0);
  });
});

describe("irr e solve", () => {
  it("TIR simples e sem troca de sinal", () => {
    expect(irr([-100, 110])!).toBeCloseTo(0.1, 6);
    expect(irr([100, 100])).toBeNull();
    expect(solve((x) => x - 3, 0, 10)!).toBeCloseTo(3, 6);
    expect(solve((x) => x + 1, 0, 10)).toBeNull();
  });
});
