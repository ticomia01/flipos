import { describe, expect, it } from "vitest";
import { evalQ, geo } from "@/engine/geometry";
import { banheiro, quarto } from "./fixtures";

describe("geo", () => {
  it("banheiro molhado com porta e janela", () => {
    const g = geo(banheiro());
    expect(g.A).toBeCloseTo(4.32, 6);
    expect(g.P).toBeCloseTo(8.4, 6);
    expect(g.O).toBeCloseTo(1.83, 6);
    expect(g.W).toBeCloseTo(20.01, 6);
    expect(g.WR).toBeCloseTo(20.01, 6);
    expect(g.WP).toBeCloseTo(0, 6);
    expect(g.RD).toBeCloseTo(7.7, 6);
    expect(g.PO).toBe(1);
    expect(g.JA).toBe(1);
  });
  it("quarto seco sem aberturas", () => {
    const g = geo(quarto());
    expect(g.RD).toBe(14);
    expect(g.WR).toBe(0);
    expect(g.WP).toBeCloseTo(14 * 2.6, 6);
  });
  it("cômodo zerado não gera NaN", () => {
    const g = geo({ id: "z", type: "fachada", name: "F", w: 0, l: 0 });
    expect(Object.values(g).every(Number.isFinite)).toBe(true);
  });
});

describe("evalQ", () => {
  const p = { id: "p", name: "P", area: 0, rooms: [quarto(), quarto(2, 5)] };
  it("códigos e multiplicadores", () => {
    expect(evalQ("A*1.3", banheiro(), p)).toBe(5.62);
    expect(evalQ("TA", null, p)).toBe(22);
    expect(evalQ("TA", null, { ...p, area: 80 })).toBe(80);
    expect(evalQ("PT", banheiro(), p)).toBe(4);
    expect(evalQ("HA", banheiro(), p)).toBe(6);
    expect(evalQ("1", null, p)).toBe(1);
    expect(evalQ("x", null, p)).toBe(0);
    expect(evalQ("", null, p)).toBe(0);
    expect(evalQ("A*abc", quarto(), p)).toBe(12);
  });
});
