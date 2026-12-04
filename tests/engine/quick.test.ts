import { describe, expect, it } from "vitest";
import { makeCtx } from "@/engine/params";
import {
  QUICK_DEFAULTS,
  quickBreakEven,
  quickCalc,
  quickMao,
  quickNotes,
  reformaCub,
  type QuickInput,
} from "@/engine/quick";
import { irPF } from "@/engine/tax";

const ctx = makeCtx({ today: "2026-12-04" });
const q = (o: Partial<QuickInput> = {}): QuickInput => ({
  ...QUICK_DEFAULTS,
  ...o,
});

describe("reforma pela planilha (CUB)", () => {
  it("(seca × 0,8 + molhada × 1,2) × CUB × 1,5 × multiplicadores", () => {
    expect(reformaCub(q({ seca: 60, molhada: 20 }), 2416.66)).toBeCloseTo(
      260_999.28,
      2,
    );
    const alto = reformaCub(
      q({
        seca: 60,
        molhada: 20,
        tipol: "comercial",
        padrao: "alto",
        turno: "noturno",
      }),
      2416.66,
    );
    expect(alto).toBeCloseTo(260_999.28 * 1.25 * 1.2 * 1.2, 2);
  });
  it("CUB vazio usa o CUB-DF padrão", () => {
    expect(
      quickCalc(ctx, q({ cub: null, seca: 60, molhada: 20 })).reforma,
    ).toBeCloseTo(260_999.28, 2);
  });
});

describe("flip", () => {
  it("PF no DF, mercado", () => {
    const r = quickCalc(ctx, q({ preco: 500_000, venda: 800_000 }));
    expect(r.itbi).toBe(10_000);
    expect(r.flip).toBe(true);
    expect(r.tax).toBeCloseTo(irPF(r.ganho!), 6);
    expect(r.net).toBeCloseTo(r.bruto! - r.tax!, 6);
  });
  it("PF isenta no único imóvel até 440 mil", () => {
    const r = quickCalc(
      ctx,
      q({ preco: 200_000, venda: 400_000, isUnico: true }),
    );
    expect(r.tax).toBe(0);
    expect(r.isento).toContain("440");
  });
  it("PJ usa os parâmetros fiscais da conta", () => {
    const i = q({ comp: "PJ", preco: 500_000, venda: 800_000 });
    const v9 =
      800_000 * 0.0365 + 64_000 * 0.15 + 4_000 * 0.1 + 800_000 * 0.12 * 0.09;
    expect(quickCalc(ctx, i).tax).toBeCloseTo(v9, 6);
    const ctx2 = makeCtx({ orgParams: { cofins: 4 } });
    expect(quickCalc(ctx2, i).tax).toBeCloseTo(v9 + 8_000, 6);
  });
  it("lance máximo e equilíbrio", () => {
    const i = q({ preco: 400_000, venda: 800_000 });
    const m = quickMao(ctx, i)!;
    expect(quickCalc(ctx, i, { preco: m }).net).toBeCloseTo(0.2 * 800_000, 0);
    const be = quickBreakEven(ctx, i)!;
    expect(quickCalc(ctx, i, { venda: be }).net).toBeCloseTo(0, 0);
    expect(quickMao(ctx, q({ venda: 0 }))).toBeNull();
  });
  it("leilão judicial: cartório padrão 0,8% e notas", () => {
    const r = quickCalc(ctx, q({ mod: "leilao_judicial", preco: 300_000 }));
    expect(r.leil).toBe(15_000);
    expect(r.cart).toBe(2_400);
    expect(quickNotes(q({ mod: "leilao_judicial" }))[0][0]).toBe(
      "Leilão judicial",
    );
  });
});

describe("morar", () => {
  it("só reformar: sem compra nem carregamento", () => {
    const r = quickCalc(
      ctx,
      q({ obj: "reformar_morar", vAtual: 600_000, venda: 750_000 }),
    );
    expect(r.preco).toBe(0);
    expect(r.itbi).toBe(0);
    expect(r.hold).toBe(0);
    expect(r.valoriz).toBe(150_000);
    expect(r.roiRef).toBeCloseTo(150_000 / r.total, 6);
  });
  it("comprar e morar com financiamento Price", () => {
    const r = quickCalc(
      ctx,
      q({
        obj: "comprar_morar",
        preco: 500_000,
        finPct: 80,
        jurosA: 11,
        finPrazo: 360,
      }),
    );
    expect(r.price).toBeCloseTo(3809.3, 0);
    expect(r.sac).toBeCloseTo(400_000 / 360 + 400_000 * (0.11 / 12), 6);
  });
  it("área zero não gera Infinity", () => {
    const r = quickCalc(ctx, q({ obj: "comprar_morar", area: 0 }));
    expect(Number.isFinite(r.m2!)).toBe(true);
  });
});
